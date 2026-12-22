import {
  Body,
  Controller,
  Delete,
  Get,
  HttpCode,
  HttpStatus,
  Param,
  ParseUUIDPipe,
  Patch,
  Post,
  Query,
} from '@nestjs/common';
import {
  ApiBearerAuth,
  ApiHeader,
  ApiOperation,
  ApiQuery,
  ApiResponse,
  ApiTags,
} from '@nestjs/swagger';
import { CurrentUser } from '@authentication/decorators/current-user.decorator';
import { ORGANIZATION_ID_HEADER } from '@common/tenant';
import { CreateProjectDto } from './dto/create-project.dto';
import { ListProjectsQueryDto } from './dto/list-projects-query.dto';
import { UpdateProjectDto } from './dto/update-project.dto';
import { OrganizationPermission } from '../organizations/permissions/organization-permission.enum';
import { OrganizationRole } from '../organizations/enums/organization-role.enum';
import { ProjectStatus } from './enums/project-status.enum';
import {
  CurrentOrganizationRole,
  RequirePermissions,
} from '../organizations/rbac';
import { ProjectsService } from './projects.service';

@ApiTags('projects')
@ApiBearerAuth()
@ApiHeader({
  name: ORGANIZATION_ID_HEADER,
  required: true,
  description: 'Active organization context for the request',
})
@Controller({ path: 'projects', version: '1' })
export class ProjectsController {
  constructor(private readonly projectsService: ProjectsService) {}

  @Post()
  @HttpCode(HttpStatus.CREATED)
  @RequirePermissions(OrganizationPermission.PROJECT_CREATE)
  @ApiOperation({ summary: 'Create a project in the active organization' })
  @ApiResponse({ status: 201, description: 'Project created successfully' })
  @ApiResponse({
    status: 400,
    description: 'Invalid project data or no active organization',
  })
  @ApiResponse({ status: 401, description: 'Unauthorized' })
  @ApiResponse({
    status: 403,
    description: 'Missing project:create permission',
  })
  create(@Body() dto: CreateProjectDto, @CurrentUser() user: { id: string }) {
    return this.projectsService.create(dto, user.id);
  }

  @Get()
  @RequirePermissions(OrganizationPermission.PROJECT_READ)
  @ApiOperation({ summary: 'List projects in the active organization' })
  @ApiQuery({
    name: 'status',
    required: false,
    enum: ProjectStatus,
    description:
      'Filter by lifecycle status. Defaults to ACTIVE; use ARCHIVED to include archived projects.',
  })
  @ApiResponse({ status: 200, description: 'Paginated project list' })
  @ApiResponse({
    status: 403,
    description: 'Missing project:read permission',
  })
  findAll(@Query() query: ListProjectsQueryDto) {
    return this.projectsService.findAll(query);
  }

  @Get(':id')
  @RequirePermissions(OrganizationPermission.PROJECT_READ)
  @ApiOperation({ summary: 'Get project by id' })
  @ApiResponse({ status: 200, description: 'Project details' })
  @ApiResponse({
    status: 403,
    description: 'Missing project:read permission',
  })
  @ApiResponse({ status: 404, description: 'Project not found' })
  findOne(@Param('id', ParseUUIDPipe) id: string) {
    return this.projectsService.findOne(id);
  }

  @Patch(':id')
  @RequirePermissions(OrganizationPermission.PROJECT_UPDATE)
  @ApiOperation({ summary: 'Update a project in the active organization' })
  @ApiResponse({ status: 200, description: 'Project updated successfully' })
  @ApiResponse({ status: 403, description: 'Project ownership required' })
  @ApiResponse({ status: 404, description: 'Project not found' })
  update(
    @Param('id', ParseUUIDPipe) id: string,
    @Body() dto: UpdateProjectDto,
    @CurrentUser() user: { id: string },
    @CurrentOrganizationRole() role: OrganizationRole,
  ) {
    return this.projectsService.update(id, dto, {
      userId: user.id,
      role,
    });
  }

  @Delete(':id')
  @HttpCode(HttpStatus.NO_CONTENT)
  @RequirePermissions(OrganizationPermission.PROJECT_DELETE)
  @ApiOperation({ summary: 'Delete a project in the active organization' })
  @ApiResponse({ status: 204, description: 'Project deleted successfully' })
  @ApiResponse({ status: 403, description: 'Admin access required' })
  @ApiResponse({ status: 404, description: 'Project not found' })
  async remove(
    @Param('id', ParseUUIDPipe) id: string,
    @CurrentUser() user: { id: string },
    @CurrentOrganizationRole() role: OrganizationRole,
  ): Promise<void> {
    await this.projectsService.remove(id, {
      userId: user.id,
      role,
    });
  }
}
