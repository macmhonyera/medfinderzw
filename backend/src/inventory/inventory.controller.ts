import {
  Body,
  Controller,
  Delete,
  Get,
  HttpCode,
  HttpStatus,
  Param,
  Patch,
  Post,
  Put,
  Query,
  Request,
  UnauthorizedException,
  UseGuards,
} from '@nestjs/common';
import {
  ApiBearerAuth,
  ApiOperation,
  ApiQuery,
  ApiTags,
} from '@nestjs/swagger';
import { IsArray, IsBoolean, IsOptional, IsString, ValidateNested } from 'class-validator';
import { Type } from 'class-transformer';
import { Role } from '@prisma/client';
import { InventoryService } from './inventory.service';
import { UpsertInventoryDto } from './dto/upsert-inventory.dto';
import { JwtAuthGuard } from '../common/guards/jwt-auth.guard';
import { OptionalJwtGuard } from '../common/guards/optional-jwt.guard';
import { RolesGuard } from '../common/guards/roles.guard';
import { Roles } from '../common/decorators/roles.decorator';
import { CurrentUser } from '../common/decorators/current-user.decorator';
import { ParseCuidPipe } from '../common/pipes/parse-cuid.pipe';

/** One row from a CSV import */
class CsvRowDto {
  @IsString()  drug_name: string;
  @IsOptional() @IsString() brand_name?: string;
  @IsString()  strength: string;
  @IsOptional() @IsString() form?: string;
  @IsOptional() @IsString() quantity_packs?: string;
  @IsOptional() @IsString() price_per_pack?: string;
  @IsOptional() @IsString() pack_size?: string;
  @IsOptional() @IsString() unit?: string;
  @IsOptional() @IsString() in_stock?: string;
  @IsOptional() @IsString() expiry_year?: string;
  @IsOptional() @IsString() expiry_month?: string;
}

class CsvImportDto {
  @IsString()
  csv: string;
}

class StockUpdateDto {
  @IsBoolean()
  inStock: boolean;

  @IsOptional()
  @IsString()
  reason?: string;
}

/**
 * All inventory endpoints are scoped to a specific branch.
 * Route: /pharmacies/:pharmacyId/branches/:branchId/inventory
 *
 * Pharmacist must be staff of the parent pharmacy.
 */
@ApiTags('Inventory')
@Controller('pharmacies/:pharmacyId/branches/:branchId/inventory')
export class InventoryController {
  constructor(private readonly inventoryService: InventoryService) {}

  @Get()
  @UseGuards(OptionalJwtGuard)
  @ApiOperation({ summary: 'List inventory for a branch (public — shows in-stock items by default)' })
  @ApiQuery({
    name: 'all',
    required: false,
    type: Boolean,
    description: 'Requires authentication + branch access. Shows all items including out-of-stock (pharmacist use).',
  })
  async list(
    @Param('pharmacyId', ParseCuidPipe) pharmacyId: string,
    @Param('branchId',   ParseCuidPipe) branchId:   string,
    @Query('all') all?: boolean,
    @Request() req?: { user?: { id: string } },
  ) {
    if (all) {
      if (!req?.user) {
        throw new UnauthorizedException('Authentication required to view full inventory');
      }
      await this.inventoryService.assertBranchAccess(pharmacyId, branchId, req.user.id);
    }
    return this.inventoryService.listForBranch(branchId, !all);
  }

  @Put()
  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles(Role.PHARMACIST, Role.ADMIN)
  @ApiBearerAuth('jwt')
  @ApiOperation({
    summary: 'Add or update a drug in this branch\'s inventory (pharmacist)',
    description:
      'Creates a new inventory item if (drugId + form + strength) does not exist; ' +
      'updates price, quantity, and expiry otherwise.',
  })
  upsert(
    @Param('branchId', ParseCuidPipe) branchId: string,
    @Body() dto: UpsertInventoryDto,
    @CurrentUser() user: { id: string },
  ) {
    return this.inventoryService.upsert(branchId, dto, user.id);
  }

  @Patch(':itemId/stock')
  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles(Role.PHARMACIST, Role.ADMIN)
  @ApiBearerAuth('jwt')
  @ApiOperation({ summary: 'Quick in-stock toggle without a full re-upload (pharmacist)' })
  toggleStock(
    @Param('branchId', ParseCuidPipe) branchId: string,
    @Param('itemId', ParseCuidPipe) itemId: string,
    @Body() dto: StockUpdateDto,
    @CurrentUser() user: { id: string },
  ) {
    return this.inventoryService.toggleStock(branchId, itemId, dto.inStock, user.id, dto.reason);
  }

  @Post('import')
  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles(Role.PHARMACIST, Role.ADMIN)
  @ApiBearerAuth('jwt')
  @ApiOperation({
    summary: 'Bulk import inventory from CSV text',
    description:
      'Accepts a CSV string with columns: drug_name, strength, form, brand_name, ' +
      'quantity_packs, price_per_pack, pack_size, unit, in_stock, expiry_year, expiry_month. ' +
      'Rows where drug_name is not found in the catalogue are skipped and reported.',
  })
  importCsv(
    @Param('branchId', ParseCuidPipe) branchId: string,
    @Body() dto: CsvImportDto,
    @CurrentUser() user: { id: string },
  ) {
    return this.inventoryService.importFromCsv(branchId, dto.csv, user.id);
  }

  @Delete(':itemId')
  @HttpCode(HttpStatus.NO_CONTENT)
  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles(Role.PHARMACIST, Role.ADMIN)
  @ApiBearerAuth('jwt')
  @ApiOperation({ summary: 'Remove a drug from branch inventory (soft delete, pharmacist)' })
  remove(
    @Param('branchId', ParseCuidPipe) branchId: string,
    @Param('itemId', ParseCuidPipe) itemId: string,
    @CurrentUser() user: { id: string },
  ) {
    return this.inventoryService.remove(branchId, itemId, user.id);
  }
}
