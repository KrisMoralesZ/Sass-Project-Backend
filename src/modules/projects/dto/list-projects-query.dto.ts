import { IsEnum, IsOptional } from 'class-validator';
import { ListQueryDto } from '@common/dto/list-query.dto';
import { ProjectStatus } from '../enums/project-status.enum';

export class ListProjectsQueryDto extends ListQueryDto {
  @IsOptional()
  @IsEnum(ProjectStatus)
  status?: ProjectStatus;
}

export const PROJECT_SORT_FIELDS = [
  'createdAt',
  'updatedAt',
  'name',
  'status',
] as const;

export type ProjectSortField = (typeof PROJECT_SORT_FIELDS)[number];
