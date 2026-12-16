import { InjectRepository } from '@nestjs/typeorm';
import { FindManyOptions, FindOptionsWhere, Repository } from 'typeorm';
import { TenantContextService } from '@common/tenant/tenant-context.service';
import { TenantScopedRepository } from '@database/repositories/tenant-scoped.repository';
import { Project } from './entities/project.entity';

export class ProjectRepository extends TenantScopedRepository<Project> {
  constructor(
    @InjectRepository(Project)
    repository: Repository<Project>,
    tenantContext: TenantContextService,
  ) {
    super(tenantContext);
    this.repository = repository;
  }

  protected readonly repository: Repository<Project>;

  findAndCount(
    options: Omit<FindManyOptions<Project>, 'where'> & {
      where?: FindOptionsWhere<Project> | FindOptionsWhere<Project>[];
    },
  ): Promise<[Project[], number]> {
    return this.repository.findAndCount({
      ...options,
      where: this.scopedWhere(options.where),
    });
  }
}
