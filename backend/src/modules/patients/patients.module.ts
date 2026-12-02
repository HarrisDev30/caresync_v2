import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { Patient } from './entities/patient.entity';
import { User } from '../users/entities/user.entity';
import { PatientsService } from './patients.service';
import { PatientsController } from './patients.controller';
import { CryptoService } from './services/crypto.service';
import { Argon2Service } from '../auth/services/argon2.service';
import { RedisService } from '../../common/services/redis.service';

@Module({
  imports: [TypeOrmModule.forFeature([Patient, User])],
  controllers: [PatientsController],
  providers: [PatientsService, CryptoService, Argon2Service, RedisService],
  exports: [PatientsService, CryptoService, TypeOrmModule],
})
export class PatientsModule {}

