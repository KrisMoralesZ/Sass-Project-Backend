import 'reflect-metadata';
import { ILike, Repository } from 'typeorm';
import { TenantContextService } from '@common/tenant/tenant-context.service';
import { RequestWithTenantContext } from '@common/tenant/types/request-with-tenant-context.type';
import { Project } from './entities/project.entity';
import { ProjectRepository } from './projects.repository';
import { ProjectStatus } from './enums/project-status.enum';

describe('ProjectRepository', () => {
  let repository: jest.Mocked<
    Pick<Repository<Project>, 'create' | 'findAndCount' | 'findOneBy'>
  >;
  let projectRepository: ProjectRepository;

  beforeEach(() => {
    repository = {
      create: jest.fn((value) => value as Project) as unknown as jest.Mocked<
        Repository<Project>
      >['create'],
      findAndCount: jest.fn(),
      findOneBy: jest.fn(),
    };

    const request = {
      tenantContext: { organizationId: 'org-1' },
    } as RequestWithTenantContext;
    projectRepository = new ProjectRepository(
      repository as unknown as Repository<Project>,
      new TenantContextService(request),
    );
  });

  it('assigns the active organization when creating a project', () => {
    projectRepository.create({ name: 'Website redesign' });

    expect(repository.create).toHaveBeenCalledWith({
      name: 'Website redesign',
      organizationId: 'org-1',
    });
  });

  it('adds the active organization to list filters', async () => {
    repository.findAndCount.mockResolvedValue([[], 0]);

    await projectRepository.findAndCount({
      where: [{ name: ILike('%site%') }, { description: ILike('%site%') }],
    });

    expect(repository.findAndCount).toHaveBeenCalledWith({
      where: [
        { name: ILike('%site%'), organizationId: 'org-1' },
        { description: ILike('%site%'), organizationId: 'org-1' },
      ],
    });
  });

  it('keeps status filters tenant-scoped', async () => {
    repository.findAndCount.mockResolvedValue([[], 0]);

    await projectRepository.findAndCount({
      where: { status: ProjectStatus.ARCHIVED },
    });

    expect(repository.findAndCount).toHaveBeenCalledWith({
      where: {
        status: ProjectStatus.ARCHIVED,
        organizationId: 'org-1',
      },
    });
  });

  it('scopes detail lookups by active organization', async () => {
    repository.findOneBy.mockResolvedValue(null);

    await projectRepository.findOneById('project-1');

    expect(repository.findOneBy).toHaveBeenCalledWith({
      id: 'project-1',
      organizationId: 'org-1',
    });
  });
});
