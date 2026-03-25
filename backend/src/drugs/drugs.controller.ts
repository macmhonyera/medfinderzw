import {
  Body,
  Controller,
  Delete,
  Get,
  Param,
  Patch,
  Post,
  Query,
  UseGuards,
} from '@nestjs/common';
import {
  ApiBearerAuth,
  ApiOperation,
  ApiQuery,
  ApiTags,
} from '@nestjs/swagger';
import { Role } from '@prisma/client';
import { DrugsService } from './drugs.service';
import { CreateDrugDto } from './dto/create-drug.dto';
import { UpdateDrugDto } from './dto/update-drug.dto';
import { CreateAliasDto } from './dto/create-alias.dto';
import { FindDrugsQueryDto } from './dto/find-drugs-query.dto';
import { JwtAuthGuard } from '../common/guards/jwt-auth.guard';
import { RolesGuard } from '../common/guards/roles.guard';
import { Roles } from '../common/decorators/roles.decorator';
import { ParseCuidPipe } from '../common/pipes/parse-cuid.pipe';

@ApiTags('Drugs')
@Controller('drugs')
export class DrugsController {
  constructor(private readonly drugsService: DrugsService) {}

  // ── Catalogue ────────────────────────────────────────────────────────────────

  @Post()
  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles(Role.ADMIN)
  @ApiBearerAuth('jwt')
  @ApiOperation({ summary: 'Add a drug to the catalogue (admin only)' })
  create(@Body() dto: CreateDrugDto) {
    return this.drugsService.create(dto);
  }

  @Get()
  @ApiOperation({ summary: 'Search or browse the drug catalogue' })
  @ApiQuery({ name: 'q', required: false, description: 'Search by generic name or alias' })
  @ApiQuery({ name: 'category', required: false, description: 'Filter by therapeutic category' })
  @ApiQuery({ name: 'zimEml', required: false, type: Boolean, description: 'Show only EML drugs' })
  @ApiQuery({ name: 'page', required: false, type: Number })
  @ApiQuery({ name: 'limit', required: false, type: Number })
  findAll(@Query() query: FindDrugsQueryDto) {
    return this.drugsService.findAll(query.q, query.category, query.zimEml, query);
  }

  @Get('categories')
  @ApiOperation({ summary: 'List all drug categories (for filter UI)' })
  categories() {
    return this.drugsService.categories();
  }

  @Get(':id')
  @ApiOperation({ summary: 'Get drug details including active aliases' })
  findOne(@Param('id', ParseCuidPipe) id: string) {
    return this.drugsService.findOne(id);
  }

  @Patch(':id')
  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles(Role.ADMIN)
  @ApiBearerAuth('jwt')
  @ApiOperation({ summary: 'Update drug info (admin only)' })
  update(
    @Param('id', ParseCuidPipe) id: string,
    @Body() dto: UpdateDrugDto,
  ) {
    return this.drugsService.update(id, dto);
  }

  // ── Aliases ──────────────────────────────────────────────────────────────────

  @Get(':id/aliases')
  @ApiOperation({ summary: 'List active aliases for a drug' })
  listAliases(@Param('id', ParseCuidPipe) id: string) {
    return this.drugsService.listAliases(id);
  }

  @Post(':id/aliases')
  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles(Role.ADMIN)
  @ApiBearerAuth('jwt')
  @ApiOperation({ summary: 'Add a brand/common name alias (admin only)' })
  addAlias(
    @Param('id', ParseCuidPipe) id: string,
    @Body() dto: CreateAliasDto,
  ) {
    return this.drugsService.addAlias(id, dto);
  }

  @Delete(':id/aliases/:aliasId')
  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles(Role.ADMIN)
  @ApiBearerAuth('jwt')
  @ApiOperation({ summary: 'Deactivate an alias (admin only)' })
  removeAlias(
    @Param('id', ParseCuidPipe) id: string,
    @Param('aliasId', ParseCuidPipe) aliasId: string,
  ) {
    return this.drugsService.removeAlias(id, aliasId);
  }
}
