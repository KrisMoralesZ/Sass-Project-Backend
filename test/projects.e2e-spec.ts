import {
  INestApplication,
  ValidationPipe,
  VersioningType,
} from '@nestjs/common';
import { Test, TestingModule } from '@nestjs/testing';
import request from 'supertest';
import { App } from 'supertest/types';
import { AppModule } from '@app/app.module';
import {
  ApiErrorResponse,
  ApiSuccessResponse,
  ErrorCode,
  HttpExceptionFilter,
  TransformResponseInterceptor,
} from '@common/index';

interface AuthData {
  user: { id: string; email: string };
  tokens: { accessToken: string };
}

interface OrganizationData {
  id: string;
  name: string;
  slug: string;
}

interface ProjectData {
  id: string;
  organizationId: string;
  ownerId: string;
  name: string;
  description: string | null;
  status: string;
  metadata: Record<string, unknown>;
}

interface ListProjectsData {
  items: ProjectData[];
  pagination: {
    total: number;
  };
}

jest.setTimeout(30000);

describe('Projects (e2e)', () => {
  let app: INestApplication<App>;

  beforeEach(async () => {
    const moduleFixture: TestingModule = await Test.createTestingModule({
      imports: [AppModule],
    }).compile();

    app = moduleFixture.createNestApplication();
    app.setGlobalPrefix('api');
    app.enableVersioning({
      type: VersioningType.URI,
      defaultVersion: '1',
    });
    app.useGlobalPipes(
      new ValidationPipe({
        whitelist: true,
        forbidNonWhitelisted: true,
        transform: true,
        transformOptions: { enableImplicitConversion: true },
      }),
    );
    app.useGlobalFilters(new HttpExceptionFilter());
    app.useGlobalInterceptors(new TransformResponseInterceptor());

    await app.init();
  });

  afterEach(async () => {
    await app.close();
  });

  it('supports the project CRUD workflow within the active organization', async () => {
    const auth = await register('project-crud');
    const organization = await createOrganization(
      auth.tokens.accessToken,
      'Project CRUD Workspace',
    );

    const createResponse = await request(app.getHttpServer())
      .post('/api/v1/projects')
      .set('Authorization', `Bearer ${auth.tokens.accessToken}`)
      .set('x-organization-id', organization.id)
      .send({
        name: 'Website redesign',
        description: 'Refresh the public website.',
        metadata: { color: 'blue' },
      })
      .expect(201);
    const created = (createResponse.body as ApiSuccessResponse<ProjectData>)
      .data;

    expect(created).toMatchObject({
      organizationId: organization.id,
      ownerId: auth.user.id,
      name: 'Website redesign',
      description: 'Refresh the public website.',
      status: 'ACTIVE',
      metadata: { color: 'blue' },
    });

    const listResponse = await request(app.getHttpServer())
      .get('/api/v1/projects')
      .set('Authorization', `Bearer ${auth.tokens.accessToken}`)
      .set('x-organization-id', organization.id)
      .expect(200);
    const listed = (listResponse.body as ApiSuccessResponse<ListProjectsData>)
      .data;

    expect(listed.pagination.total).toBe(1);
    expect(listed.items).toEqual(
      expect.arrayContaining([expect.objectContaining({ id: created.id })]),
    );

    await request(app.getHttpServer())
      .get(`/api/v1/projects/${created.id}`)
      .set('Authorization', `Bearer ${auth.tokens.accessToken}`)
      .set('x-organization-id', organization.id)
      .expect(200)
      .expect((response) => {
        const project = (response.body as ApiSuccessResponse<ProjectData>).data;
        expect(project.id).toBe(created.id);
        expect(project.organizationId).toBe(organization.id);
      });

    await request(app.getHttpServer())
      .patch(`/api/v1/projects/${created.id}`)
      .set('Authorization', `Bearer ${auth.tokens.accessToken}`)
      .set('x-organization-id', organization.id)
      .send({
        name: 'Updated website',
        status: 'ARCHIVED',
      })
      .expect(200)
      .expect((response) => {
        const project = (response.body as ApiSuccessResponse<ProjectData>).data;
        expect(project.name).toBe('Updated website');
        expect(project.status).toBe('ARCHIVED');
        expect(project.description).toBe('Refresh the public website.');
      });

    await request(app.getHttpServer())
      .delete(`/api/v1/projects/${created.id}`)
      .set('Authorization', `Bearer ${auth.tokens.accessToken}`)
      .set('x-organization-id', organization.id)
      .expect(204);

    await request(app.getHttpServer())
      .get(`/api/v1/projects/${created.id}`)
      .set('Authorization', `Bearer ${auth.tokens.accessToken}`)
      .set('x-organization-id', organization.id)
      .expect(404);
  });

  it('does not expose a project through another active organization', async () => {
    const auth = await register('project-isolation');
    const firstOrganization = await createOrganization(
      auth.tokens.accessToken,
      'First Project Workspace',
    );
    const secondOrganization = await createOrganization(
      auth.tokens.accessToken,
      'Second Project Workspace',
    );

    const createResponse = await request(app.getHttpServer())
      .post('/api/v1/projects')
      .set('Authorization', `Bearer ${auth.tokens.accessToken}`)
      .set('x-organization-id', firstOrganization.id)
      .send({ name: 'Private project' })
      .expect(201);
    const project = (createResponse.body as ApiSuccessResponse<ProjectData>)
      .data;

    const listResponse = await request(app.getHttpServer())
      .get('/api/v1/projects')
      .set('Authorization', `Bearer ${auth.tokens.accessToken}`)
      .set('x-organization-id', secondOrganization.id)
      .expect(200);
    const listed = (listResponse.body as ApiSuccessResponse<ListProjectsData>)
      .data;

    expect(listed.items).toEqual([]);
    expect(listed.pagination.total).toBe(0);

    await request(app.getHttpServer())
      .get(`/api/v1/projects/${project.id}`)
      .set('Authorization', `Bearer ${auth.tokens.accessToken}`)
      .set('x-organization-id', secondOrganization.id)
      .expect(404)
      .expect((response) => {
        const body = response.body as ApiErrorResponse;
        expect(body.error.code).toBe(ErrorCode.RESOURCE_NOT_FOUND);
      });

    await request(app.getHttpServer())
      .patch(`/api/v1/projects/${project.id}`)
      .set('Authorization', `Bearer ${auth.tokens.accessToken}`)
      .set('x-organization-id', secondOrganization.id)
      .send({ name: 'Cross-tenant update' })
      .expect(404);

    await request(app.getHttpServer())
      .delete(`/api/v1/projects/${project.id}`)
      .set('Authorization', `Bearer ${auth.tokens.accessToken}`)
      .set('x-organization-id', secondOrganization.id)
      .expect(404);

    await request(app.getHttpServer())
      .get(`/api/v1/projects/${project.id}`)
      .set('Authorization', `Bearer ${auth.tokens.accessToken}`)
      .set('x-organization-id', firstOrganization.id)
      .expect(200);
  });

  async function register(label: string): Promise<AuthData> {
    const response = await request(app.getHttpServer())
      .post('/api/v1/auth/register')
      .send({
        email: `${label}-${Date.now()}-${Math.random()
          .toString(36)
          .slice(2, 8)}@example.com`,
        password: 'Password1',
        displayName: label,
      })
      .expect(201);

    return (response.body as ApiSuccessResponse<AuthData>).data;
  }

  async function createOrganization(
    accessToken: string,
    name: string,
  ): Promise<OrganizationData> {
    const response = await request(app.getHttpServer())
      .post('/api/v1/organizations')
      .set('Authorization', `Bearer ${accessToken}`)
      .send({
        name,
        slug: `${name.toLowerCase().replaceAll(' ', '-')}-${Date.now()}`,
      })
      .expect(201);

    return (response.body as ApiSuccessResponse<OrganizationData>).data;
  }
});
