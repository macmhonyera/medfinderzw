import {
  Body,
  Controller,
  Get,
  HttpCode,
  HttpStatus,
  Post,
  UseGuards,
} from '@nestjs/common';
import {
  ApiBearerAuth,
  ApiCreatedResponse,
  ApiOkResponse,
  ApiOperation,
  ApiTags,
  ApiUnauthorizedResponse,
} from '@nestjs/swagger';
import { AuthService } from './auth.service';
import { RegisterDto } from './dto/register.dto';
import { LoginDto } from './dto/login.dto';
import { PharmacyOnboardDto } from './dto/pharmacy-onboard.dto';
import { JwtAuthGuard } from '../common/guards/jwt-auth.guard';
import { CurrentUser } from '../common/decorators/current-user.decorator';

@ApiTags('Auth')
@Controller('auth')
export class AuthController {
  constructor(private readonly authService: AuthService) {}

  @Post('register')
  @ApiOperation({ summary: 'Register a new user account (patient or pharmacist)' })
  @ApiCreatedResponse({ description: 'Account created — returns user and JWT' })
  register(@Body() dto: RegisterDto) {
    return this.authService.register(dto);
  }

  @Post('pharmacy-onboard')
  @ApiOperation({
    summary: 'Self-service pharmacy registration (pending admin approval)',
    description:
      'Creates a pharmacist user account + pharmacy record in a single request. ' +
      'The pharmacy is inactive until an admin approves it via PATCH /pharmacies/:id/approve.',
  })
  onboardPharmacy(@Body() dto: PharmacyOnboardDto) {
    return this.authService.onboardPharmacy(dto);
  }

  @Post('login')
  @HttpCode(HttpStatus.OK)
  @ApiOperation({ summary: 'Login and receive a JWT' })
  @ApiOkResponse({ description: 'Login successful — returns user and JWT' })
  @ApiUnauthorizedResponse({ description: 'Invalid credentials' })
  login(@Body() dto: LoginDto) {
    return this.authService.login(dto);
  }

  @Get('me')
  @UseGuards(JwtAuthGuard)
  @ApiBearerAuth('jwt')
  @ApiOperation({ summary: 'Return the current authenticated user' })
  @ApiOkResponse({ description: 'Current user profile' })
  me(@CurrentUser() user: { id: string }) {
    return this.authService.me(user.id);
  }
}
