import {
  Body,
  Controller,
  Get,
  Param,
  Patch,
  Post,
  UseGuards,
} from '@nestjs/common';
import {
  ApiBearerAuth,
  ApiOperation,
  ApiTags,
} from '@nestjs/swagger';
import { Role } from '@prisma/client';
import { ReservationsService } from './reservations.service';
import { CreateReservationDto } from './dto/create-reservation.dto';
import { RespondReservationDto } from './dto/respond-reservation.dto';
import { JwtAuthGuard } from '../common/guards/jwt-auth.guard';
import { RolesGuard } from '../common/guards/roles.guard';
import { Roles } from '../common/decorators/roles.decorator';
import { CurrentUser } from '../common/decorators/current-user.decorator';
import { ParseCuidPipe } from '../common/pipes/parse-cuid.pipe';

@ApiTags('Reservations')
@Controller('reservations')
@UseGuards(JwtAuthGuard)
@ApiBearerAuth('jwt')
export class ReservationsController {
  constructor(private readonly reservationsService: ReservationsService) {}

  // ── Patient endpoints ─────────────────────────────────────────────────────

  @Post()
  @ApiOperation({
    summary: 'Place a reservation (patient)',
    description:
      'Locks the price at the current inventory rate. ' +
      'The hold expires after 4 hours if not confirmed.',
  })
  create(
    @Body() dto: CreateReservationDto,
    @CurrentUser() user: { id: string },
  ) {
    return this.reservationsService.create(dto, user.id);
  }

  @Get('my')
  @ApiOperation({ summary: 'List all my reservations — all statuses (patient)' })
  listMine(@CurrentUser() user: { id: string }) {
    return this.reservationsService.listMine(user.id);
  }

  @Get('my/:id')
  @ApiOperation({ summary: 'Get a single reservation (patient)' })
  findMine(
    @Param('id', ParseCuidPipe) id: string,
    @CurrentUser() user: { id: string },
  ) {
    return this.reservationsService.findMine(id, user.id);
  }

  @Patch('my/:id/cancel')
  @ApiOperation({
    summary: 'Cancel a reservation (patient)',
    description: 'Only PENDING or CONFIRMED reservations can be cancelled.',
  })
  cancel(
    @Param('id', ParseCuidPipe) id: string,
    @CurrentUser() user: { id: string },
  ) {
    return this.reservationsService.cancel(id, user.id);
  }

  // ── Pharmacy staff endpoints ───────────────────────────────────────────────

  @Get('all')
  @UseGuards(RolesGuard)
  @Roles(Role.PHARMACIST, Role.ADMIN)
  @ApiOperation({ summary: 'All active reservations across all managed branches (pharmacist)' })
  listAll(@CurrentUser() user: { id: string }) {
    return this.reservationsService.listAll(user.id);
  }

  @Get('branch/:branchId')
  @UseGuards(RolesGuard)
  @Roles(Role.PHARMACIST, Role.ADMIN)
  @ApiOperation({ summary: 'List active pending/confirmed/ready reservations for a branch (pharmacist)' })
  listForBranch(
    @Param('branchId', ParseCuidPipe) branchId: string,
    @CurrentUser() user: { id: string },
  ) {
    return this.reservationsService.listForBranch(branchId, user.id);
  }

  @Post(':id/respond')
  @UseGuards(RolesGuard)
  @Roles(Role.PHARMACIST, Role.ADMIN)
  @ApiOperation({
    summary: 'Confirm or decline a reservation (pharmacist)',
    description: 'Creates a PharmacyResponse record and updates the reservation status atomically.',
  })
  respond(
    @Param('id', ParseCuidPipe) id: string,
    @Body() dto: RespondReservationDto,
    @CurrentUser() user: { id: string },
  ) {
    return this.reservationsService.respond(id, dto, user.id);
  }

  @Patch(':id/ready')
  @UseGuards(RolesGuard)
  @Roles(Role.PHARMACIST, Role.ADMIN)
  @ApiOperation({ summary: 'Mark reservation as READY — medicine is set aside (pharmacist)' })
  markReady(
    @Param('id', ParseCuidPipe) id: string,
    @CurrentUser() user: { id: string },
  ) {
    return this.reservationsService.markReady(id, user.id);
  }

  @Patch(':id/collected')
  @UseGuards(RolesGuard)
  @Roles(Role.PHARMACIST, Role.ADMIN)
  @ApiOperation({ summary: 'Mark reservation as COLLECTED (pharmacist)' })
  markCollected(
    @Param('id', ParseCuidPipe) id: string,
    @CurrentUser() user: { id: string },
  ) {
    return this.reservationsService.markCollected(id, user.id);
  }

  @Post('sweep/expire')
  @UseGuards(RolesGuard)
  @Roles(Role.ADMIN)
  @ApiOperation({
    summary: 'Expire overdue PENDING/CONFIRMED reservations (admin / cron trigger)',
    description:
      'Sets status=EXPIRED for all reservations whose expiresAt has passed. ' +
      'Wire this to a cron job — e.g. call it every 15 minutes.',
  })
  expireOverdue() {
    return this.reservationsService.expireOverdue();
  }
}
