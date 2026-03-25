import {
  ConflictException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service';
import { CreateDrugDto } from './dto/create-drug.dto';
import { UpdateDrugDto } from './dto/update-drug.dto';
import { CreateAliasDto } from './dto/create-alias.dto';
import { PaginationDto, paginate } from '../common/dto/pagination.dto';

@Injectable()
export class DrugsService {
  constructor(private readonly prisma: PrismaService) {}

  // ── Catalogue ───────────────────────────────────────────────────────────────

  async create(dto: CreateDrugDto) {
    const existing = await this.prisma.drug.findUnique({
      where: { name: dto.name },
      select: { id: true },
    });
    if (existing) {
      throw new ConflictException(`Drug "${dto.name}" already exists in the catalogue`);
    }
    return this.prisma.drug.create({ data: dto, include: { aliases: true } });
  }

  async findAll(
    query?: string,
    category?: string,
    zimEmlOnly?: boolean,
    pagination: PaginationDto = new PaginationDto(),
  ) {
    const where = {
      ...(query
        ? {
            OR: [
              { name: { contains: query, mode: 'insensitive' as const } },
              { aliases: { some: { name: { contains: query, mode: 'insensitive' as const }, isActive: true } } },
            ],
          }
        : {}),
      ...(category ? { category: { contains: category, mode: 'insensitive' as const } } : {}),
      ...(zimEmlOnly ? { isOnZimEML: true } : {}),
    };

    const [total, items] = await Promise.all([
      this.prisma.drug.count({ where }),
      this.prisma.drug.findMany({
        where,
        include: {
          aliases: { where: { isActive: true }, orderBy: { name: 'asc' } },
          _count: { select: { inventory: true } },
        },
        orderBy: { name: 'asc' },
        skip: pagination.skip,
        take: pagination.limit,
      }),
    ]);

    return paginate(items, total, pagination);
  }

  async findOne(id: string) {
    const drug = await this.prisma.drug.findUnique({
      where: { id },
      include: {
        aliases: { where: { isActive: true }, orderBy: { name: 'asc' } },
        _count: { select: { inventory: { where: { inStock: true } } } },
      },
    });
    if (!drug) throw new NotFoundException('Drug not found');
    return drug;
  }

  async update(id: string, dto: UpdateDrugDto) {
    await this.findOne(id); // ensures 404 if missing
    return this.prisma.drug.update({
      where: { id },
      data: dto,
      include: { aliases: { where: { isActive: true } } },
    });
  }

  // ── Aliases ─────────────────────────────────────────────────────────────────

  async addAlias(drugId: string, dto: CreateAliasDto) {
    await this.findOne(drugId);

    // Check for duplicate name across all drugs (prevent search ambiguity)
    const duplicate = await this.prisma.drugAlias.findFirst({
      where: { name: { equals: dto.name, mode: 'insensitive' } },
      include: { drug: { select: { name: true } } },
    });
    if (duplicate) {
      throw new ConflictException(
        `Alias "${dto.name}" already belongs to drug "${duplicate.drug.name}"`,
      );
    }

    return this.prisma.drugAlias.create({
      data: { drugId, name: dto.name, type: dto.type },
    });
  }

  async removeAlias(drugId: string, aliasId: string) {
    const alias = await this.prisma.drugAlias.findFirst({
      where: { id: aliasId, drugId },
    });
    if (!alias) throw new NotFoundException('Alias not found');

    // Soft-delete: deactivate rather than hard-delete to preserve search history
    return this.prisma.drugAlias.update({
      where: { id: aliasId },
      data: { isActive: false },
    });
  }

  async listAliases(drugId: string) {
    await this.findOne(drugId);
    return this.prisma.drugAlias.findMany({
      where: { drugId, isActive: true },
      orderBy: { name: 'asc' },
    });
  }

  // ── Categories ──────────────────────────────────────────────────────────────

  /** Returns unique category names — useful for populating filter dropdowns */
  async categories() {
    const rows = await this.prisma.drug.findMany({
      distinct: ['category'],
      select: { category: true },
      orderBy: { category: 'asc' },
    });
    return rows.map((r) => r.category);
  }
}
