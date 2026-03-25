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
import { PharmaciesService } from './pharmacies.service';
import { CreatePharmacyDto } from './dto/create-pharmacy.dto';
import { CreateBranchDto } from './dto/create-branch.dto';
import { UpdateBranchDto } from './dto/update-branch.dto';
import { UpdatePharmacyDto } from './dto/update-pharmacy.dto';
import { AddStaffDto } from './dto/add-staff.dto';
import { JwtAuthGuard } from '../common/guards/jwt-auth.guard';
import { RolesGuard } from '../common/guards/roles.guard';
import { Roles } from '../common/decorators/roles.decorator';
import { CurrentUser } from '../common/decorators/current-user.decorator';
import { ParseCuidPipe } from '../common/pipes/parse-cuid.pipe';
import { PaginationDto } from '../common/dto/pagination.dto';

// Inline combined DTO used only for the "create pharmacy + first branch" endpoint
import { Type } from 'class-transformer';
import { ValidateNested } from 'class-validator';
import { ApiProperty } from '@nestjs/swagger';

class CreatePharmacyWithBranchDto {
  @ApiProperty({ type: CreatePharmacyDto })
  @ValidateNested()
  @Type(() => CreatePharmacyDto)
  pharmacy: CreatePharmacyDto;

  @ApiProperty({ type: CreateBranchDto })
  @ValidateNested()
  @Type(() => CreateBranchDto)
  branch: CreateBranchDto;
}

@ApiTags('Pharmacies')
@Controller('pharmacies')
export class PharmaciesController {
  constructor(private readonly pharmaciesService: PharmaciesService) {}

  // ── Pharmacy (parent) ─────────────────────────────────────────────────────

  @Post()
  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles(Role.PHARMACIST, Role.ADMIN)
  @ApiBearerAuth('jwt')
  @ApiOperation({
    summary: 'Register a new pharmacy + first branch in one request (pharmacist)',
  })
  create(
    @Body() dto: CreatePharmacyWithBranchDto,
    @CurrentUser() user: { id: string },
  ) {
    return this.pharmaciesService.createWithFirstBranch(
      dto.pharmacy,
      dto.branch,
      user.id,
    );
  }

  @Get()
  @ApiOperation({ summary: 'List all active pharmacies, optionally filtered by city' })
  @ApiQuery({ name: 'city', required: false })
  @ApiQuery({ name: 'page', required: false, type: Number })
  @ApiQuery({ name: 'limit', required: false, type: Number })
  findAll(
    @Query('city') city?: string,
    @Query() pagination?: PaginationDto,
  ) {
    return this.pharmaciesService.findAllPharmacies(city, pagination);
  }

  @Get('my')
  @UseGuards(JwtAuthGuard)
  @ApiBearerAuth('jwt')
  @ApiOperation({ summary: 'List pharmacies + branches where the authenticated user is staff (pharmacist)' })
  getMine(@CurrentUser() user: { id: string }) {
    return this.pharmaciesService.findMyPharmacies(user.id);
  }

  @Get('pending')
  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles(Role.ADMIN)
  @ApiBearerAuth('jwt')
  @ApiOperation({ summary: 'Admin: list pharmacies pending approval' })
  getPending() {
    return this.pharmaciesService.findPendingPharmacies();
  }

  @Get(':id')
  @ApiOperation({ summary: 'Get pharmacy details including all active branches' })
  findOne(@Param('id', ParseCuidPipe) id: string) {
    return this.pharmaciesService.findPharmacyById(id);
  }

  @Patch(':id')
  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles(Role.PHARMACIST, Role.ADMIN)
  @ApiBearerAuth('jwt')
  @ApiOperation({ summary: 'Update pharmacy profile (name, logo, description, website)' })
  updatePharmacy(
    @Param('id', ParseCuidPipe) id: string,
    @Body() dto: UpdatePharmacyDto,
    @CurrentUser() user: { id: string },
  ) {
    return this.pharmaciesService.updatePharmacy(id, dto, user.id);
  }

  @Patch(':id/approve')
  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles(Role.ADMIN)
  @ApiBearerAuth('jwt')
  @ApiOperation({ summary: 'Admin: approve a pending pharmacy' })
  approve(@Param('id', ParseCuidPipe) id: string) {
    return this.pharmaciesService.approvePharmacy(id);
  }

  @Patch(':id/reject')
  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles(Role.ADMIN)
  @ApiBearerAuth('jwt')
  @ApiOperation({ summary: 'Admin: reject a pending pharmacy' })
  reject(@Param('id', ParseCuidPipe) id: string) {
    return this.pharmaciesService.rejectPharmacy(id);
  }

  @Post(':id/branches/:branchId/webhook-key')
  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles(Role.PHARMACIST, Role.ADMIN)
  @ApiBearerAuth('jwt')
  @ApiOperation({ summary: 'Generate (or regenerate) a webhook key for a branch' })
  regenerateWebhookKey(
    @Param('id', ParseCuidPipe) pharmacyId: string,
    @Param('branchId', ParseCuidPipe) branchId: string,
    @CurrentUser() user: { id: string },
  ) {
    return this.pharmaciesService.regenerateWebhookKey(pharmacyId, branchId, user.id);
  }

  // ── Branches ──────────────────────────────────────────────────────────────

  @Post(':id/branches')
  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles(Role.PHARMACIST, Role.ADMIN)
  @ApiBearerAuth('jwt')
  @ApiOperation({ summary: 'Add a new branch to an existing pharmacy (pharmacist)' })
  addBranch(
    @Param('id', ParseCuidPipe) pharmacyId: string,
    @Body() dto: CreateBranchDto,
    @CurrentUser() user: { id: string },
  ) {
    return this.pharmaciesService.addBranch(pharmacyId, dto, user.id);
  }

  @Get(':id/branches')
  @ApiOperation({ summary: 'List all active branches for a pharmacy' })
  listBranches(@Param('id', ParseCuidPipe) pharmacyId: string) {
    return this.pharmaciesService.listBranches(pharmacyId);
  }

  @Get(':id/branches/:branchId')
  @ApiOperation({ summary: 'Get branch details with current in-stock inventory' })
  findBranch(
    @Param('id', ParseCuidPipe) pharmacyId: string,
    @Param('branchId', ParseCuidPipe) branchId: string,
  ) {
    return this.pharmaciesService.findBranchById(pharmacyId, branchId);
  }

  @Patch(':id/branches/:branchId')
  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles(Role.PHARMACIST, Role.ADMIN)
  @ApiBearerAuth('jwt')
  @ApiOperation({ summary: 'Update branch info — hours, contact, location (pharmacist)' })
  updateBranch(
    @Param('id', ParseCuidPipe) pharmacyId: string,
    @Param('branchId', ParseCuidPipe) branchId: string,
    @Body() dto: UpdateBranchDto,
    @CurrentUser() user: { id: string },
  ) {
    return this.pharmaciesService.updateBranch(pharmacyId, branchId, dto, user.id);
  }

  @Delete(':id/branches/:branchId')
  @HttpCode(HttpStatus.NO_CONTENT)
  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles(Role.PHARMACIST, Role.ADMIN)
  @ApiBearerAuth('jwt')
  @ApiOperation({ summary: 'Deactivate a branch (soft delete, pharmacist only)' })
  deleteBranch(
    @Param('id', ParseCuidPipe) pharmacyId: string,
    @Param('branchId', ParseCuidPipe) branchId: string,
    @CurrentUser() user: { id: string },
  ) {
    return this.pharmaciesService.deactivateBranch(pharmacyId, branchId, user.id);
  }

  // ── Staff management ──────────────────────────────────────────────────────

  @Post(':id/staff')
  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles(Role.PHARMACIST, Role.ADMIN)
  @ApiBearerAuth('jwt')
  @ApiOperation({ summary: 'Add a staff member (branch-specific or pharmacy-wide)' })
  addStaff(
    @Param('id', ParseCuidPipe) pharmacyId: string,
    @Body() dto: AddStaffDto,
    @CurrentUser() user: { id: string },
  ) {
    return this.pharmaciesService.addStaff(pharmacyId, dto, user.id);
  }

  @Get(':id/staff')
  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles(Role.PHARMACIST, Role.ADMIN)
  @ApiBearerAuth('jwt')
  @ApiOperation({ summary: 'List all staff entries for a pharmacy' })
  listStaff(
    @Param('id', ParseCuidPipe) pharmacyId: string,
    @CurrentUser() user: { id: string },
  ) {
    return this.pharmaciesService.listStaff(pharmacyId, user.id);
  }

  @Delete(':id/staff/:staffEntryId')
  @HttpCode(HttpStatus.NO_CONTENT)
  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles(Role.PHARMACIST, Role.ADMIN)
  @ApiBearerAuth('jwt')
  @ApiOperation({ summary: 'Remove a staff entry' })
  removeStaff(
    @Param('id', ParseCuidPipe) pharmacyId: string,
    @Param('staffEntryId', ParseCuidPipe) staffEntryId: string,
    @CurrentUser() user: { id: string },
  ) {
    return this.pharmaciesService.removeStaff(pharmacyId, staffEntryId, user.id);
  }
}
