import { PartialType } from '@nestjs/swagger';
import { CreateDrugDto } from './create-drug.dto';

// All fields optional — standard NestJS pattern via PartialType
export class UpdateDrugDto extends PartialType(CreateDrugDto) {}
