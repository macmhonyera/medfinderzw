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
import { UsersService } from './users.service';
import { UpdateProfileDto, ChangePasswordDto } from './dto/update-profile.dto';
import { AddFavoriteDto } from './dto/add-favorite.dto';
import { JwtAuthGuard } from '../common/guards/jwt-auth.guard';
import { CurrentUser } from '../common/decorators/current-user.decorator';
import { ParseCuidPipe } from '../common/pipes/parse-cuid.pipe';

@ApiTags('Users')
@Controller('users')
@UseGuards(JwtAuthGuard)
@ApiBearerAuth('jwt')
export class UsersController {
  constructor(private readonly usersService: UsersService) {}

  // ── Profile ───────────────────────────────────────────────────────────────

  @Get('me')
  @ApiOperation({ summary: 'Get current user profile' })
  getMe(@CurrentUser() user: { id: string }) {
    return this.usersService.findById(user.id);
  }

  @Patch('me')
  @ApiOperation({ summary: 'Update profile — name, phone' })
  updateMe(
    @CurrentUser() user: { id: string },
    @Body() dto: UpdateProfileDto,
  ) {
    return this.usersService.updateProfile(user.id, dto);
  }

  @Patch('me/password')
  @HttpCode(HttpStatus.OK)
  @ApiOperation({ summary: 'Change password' })
  changePassword(
    @CurrentUser() user: { id: string },
    @Body() dto: ChangePasswordDto,
  ) {
    return this.usersService.changePassword(user.id, dto);
  }

  // ── Search history ─────────────────────────────────────────────────────────

  @Get('me/history')
  @ApiOperation({ summary: 'Get recent search history (up to 50 entries)' })
  @ApiQuery({ name: 'limit', required: false, type: Number, description: 'Max entries to return' })
  getHistory(
    @CurrentUser() user: { id: string },
    @Query('limit') limit?: number,
  ) {
    return this.usersService.getSearchHistory(user.id, limit);
  }

  @Delete('me/history')
  @HttpCode(HttpStatus.OK)
  @ApiOperation({ summary: 'Clear all search history' })
  clearHistory(@CurrentUser() user: { id: string }) {
    return this.usersService.clearAllSearchHistory(user.id);
  }

  @Delete('me/history/:id')
  @HttpCode(HttpStatus.OK)
  @ApiOperation({ summary: 'Remove a single history entry' })
  deleteHistoryEntry(
    @Param('id', ParseCuidPipe) id: string,
    @CurrentUser() user: { id: string },
  ) {
    return this.usersService.deleteSearchHistory(user.id, id);
  }

  // ── Favourites ─────────────────────────────────────────────────────────────

  @Get('me/favorites')
  @ApiOperation({ summary: 'List bookmarked pharmacy branches' })
  getFavorites(@CurrentUser() user: { id: string }) {
    return this.usersService.getFavorites(user.id);
  }

  @Post('me/favorites')
  @ApiOperation({ summary: 'Bookmark a pharmacy branch' })
  addFavorite(
    @CurrentUser() user: { id: string },
    @Body() dto: AddFavoriteDto,
  ) {
    return this.usersService.addFavorite(user.id, dto);
  }

  @Delete('me/favorites/:branchId')
  @HttpCode(HttpStatus.OK)
  @ApiOperation({ summary: 'Remove a pharmacy branch from favourites' })
  removeFavorite(
    @Param('branchId', ParseCuidPipe) branchId: string,
    @CurrentUser() user: { id: string },
  ) {
    return this.usersService.removeFavorite(user.id, branchId);
  }
}
