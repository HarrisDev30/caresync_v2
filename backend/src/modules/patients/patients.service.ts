import {
  Injectable,
  NotFoundException,
  ConflictException,
  Optional,
} from '@nestjs/common';
import * as crypto from 'crypto';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository, Like, ILike } from 'typeorm';
import { Patient } from './entities/patient.entity';
import { User } from '../users/entities/user.entity';
import { CreatePatientDto, UpdatePatientDto, PatientSearchQueryDto } from './dto/patient.dto';
import { CryptoService } from './services/crypto.service';
import { Argon2Service } from '../auth/services/argon2.service';
import { UserRole } from '../../common/constants/enums';

@Injectable()
export class PatientsService {
  constructor(
    @InjectRepository(Patient)
    private readonly patientRepository: Repository<Patient>,
    private readonly cryptoService: CryptoService,
    @Optional()
    @InjectRepository(User)
    private readonly userRepository?: Repository<User>,
    @Optional()
    private readonly argon2Service?: Argon2Service,
  ) {}

  private generateTemporaryPassword(): string {
    const chars = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
    const pick = (len: number) =>
      Array.from({ length: len }, () => chars[crypto.randomInt(0, chars.length)]).join('');
    return `CS-${pick(4)}-${pick(4)}`;
  }

  private async generateMrn(): Promise<string> {
    const year = new Date().getFullYear();
    const count = await this.patientRepository.count();
    let sequenceNumber = count + 1;
    let candidate = `CS-${year}-${String(sequenceNumber).padStart(6, '0')}`;
    while (await this.patientRepository.findOne({ where: { mrn: candidate } })) {
      sequenceNumber++;
      candidate = `CS-${year}-${String(sequenceNumber).padStart(6, '0')}`;
    }
    return candidate;
  }

  async create(dto: CreatePatientDto) {
    const mrn = await this.generateMrn();

    // Encrypt sensitive PHI fields at rest
    const nationalIdEncrypted = this.cryptoService.encrypt(dto.nationalId);
    const phoneEncrypted = this.cryptoService.encrypt(dto.phoneNumber);
    const emailEncrypted = this.cryptoService.encrypt(dto.email);
    const addressEncrypted = this.cryptoService.encrypt(dto.address);
    const emergencyContactPhoneEncrypted = dto.emergencyContactPhone
      ? this.cryptoService.encrypt(dto.emergencyContactPhone)
      : undefined;

    const patient = this.patientRepository.create({
      mrn,
      firstName: dto.firstName,
      lastName: dto.lastName,
      dateOfBirth: dto.dateOfBirth,
      gender: dto.gender,
      bloodType: dto.bloodType,
      nationalIdEncrypted,
      phoneEncrypted,
      emailEncrypted,
      addressEncrypted,
      emergencyContactName: dto.emergencyContactName,
      emergencyContactPhoneEncrypted,
      knownAllergies: dto.knownAllergies || [],
      isActive: true,
    });

    const saved = await this.patientRepository.save(patient);

    let portalCredentials: { email: string; temporaryPassword: string } | undefined;
    const cleanEmail = dto.email?.trim().toLowerCase();
    if (
      cleanEmail &&
      cleanEmail !== 'patient@example.com' &&
      this.userRepository &&
      this.argon2Service
    ) {
      const existingUser = await this.userRepository.findOne({ where: { email: cleanEmail } });
      if (!existingUser) {
        const temporaryPassword = this.generateTemporaryPassword();
        const passwordHash = await this.argon2Service.hash(temporaryPassword);
        await this.userRepository.save(
          this.userRepository.create({
            email: cleanEmail,
            passwordHash,
            firstName: dto.firstName,
            lastName: dto.lastName,
            role: UserRole.PATIENT,
            department: 'Patient Self-Service Portal',
            patientId: saved.id,
            isActive: true,
            sessionLocked: false,
          }),
        );
        portalCredentials = {
          email: cleanEmail,
          temporaryPassword,
        };
      }
    }

    return {
      id: saved.id,
      mrn: saved.mrn,
      firstName: saved.firstName,
      lastName: saved.lastName,
      dateOfBirth: saved.dateOfBirth,
      gender: saved.gender,
      bloodType: saved.bloodType,
      maskedNationalId: this.cryptoService.maskNationalId(dto.nationalId),
      knownAllergies: saved.knownAllergies,
      createdAt: saved.createdAt,
      ...(portalCredentials ? { portalCredentials } : {}),
    };
  }

  async findAll(query: PatientSearchQueryDto) {
    const page = Math.max(1, Number(query.page) || 1);
    const limit = Math.min(100, Math.max(1, Number(query.limit) || 20));
    const skip = (page - 1) * limit;

    const queryBuilder = this.patientRepository.createQueryBuilder('patient')
      .where('patient.deletedAt IS NULL');

    if (query.query) {
      const q = `%${query.query.trim()}%`;
      queryBuilder.andWhere(
        '(patient.mrn ILIKE :q OR patient.firstName ILIKE :q OR patient.lastName ILIKE :q)',
        { q },
      );
    }

    if (query.dob) {
      queryBuilder.andWhere('patient.dateOfBirth = :dob', { dob: query.dob });
    }

    queryBuilder.orderBy('patient.createdAt', 'DESC').skip(skip).take(limit);

    const [patients, total] = await queryBuilder.getManyAndCount();

    const items = patients.map((p) => {
      let decryptedPhone = '';
      if (p.phoneEncrypted) {
        try {
          decryptedPhone = this.cryptoService.decrypt(p.phoneEncrypted);
        } catch {}
      }

      let decryptedEmergencyPhone = '';
      if (p.emergencyContactPhoneEncrypted) {
        try {
          decryptedEmergencyPhone = this.cryptoService.decrypt(p.emergencyContactPhoneEncrypted);
        } catch {}
      }

      const emergencyContact = p.emergencyContactName
        ? decryptedEmergencyPhone
          ? `${p.emergencyContactName} — ${decryptedEmergencyPhone}`
          : p.emergencyContactName
        : '';

      return {
        id: p.id,
        mrn: p.mrn,
        fullName: p.fullName,
        firstName: p.firstName,
        lastName: p.lastName,
        dateOfBirth: p.dateOfBirth,
        gender: p.gender,
        bloodType: p.bloodType,
        phone: decryptedPhone || '',
        phoneNumber: decryptedPhone || '',
        maskedPhone: decryptedPhone ? this.cryptoService.maskPhone(decryptedPhone) : '',
        emergencyContact,
        knownAllergies: p.knownAllergies || [],
        createdAt: p.createdAt,
      };
    });

    return {
      items,
      meta: {
        total,
        page,
        limit,
        totalPages: Math.ceil(total / limit),
      },
    };
  }

  async findById(id: string, role: UserRole) {
    const patient = await this.patientRepository.findOne({
      where: { id },
    });

    if (!patient) {
      throw new NotFoundException(`Patient with ID ${id} not found`);
    }

    // Role-based access control on sensitive contact details
    const canViewFullDetails =
      role === UserRole.PHYSICIAN || role === UserRole.RECEPTIONIST || role === UserRole.ADMINISTRATOR || role === UserRole.TRIAGE_NURSE;

    let contact: any = null;

    if (canViewFullDetails) {
      contact = {
        phoneNumber: patient.phoneEncrypted ? this.cryptoService.decrypt(patient.phoneEncrypted) : '',
        email: patient.emailEncrypted ? this.cryptoService.decrypt(patient.emailEncrypted) : '',
        address: patient.addressEncrypted ? this.cryptoService.decrypt(patient.addressEncrypted) : '',
        emergencyContactName: patient.emergencyContactName,
        emergencyContactPhone: patient.emergencyContactPhoneEncrypted
          ? this.cryptoService.decrypt(patient.emergencyContactPhoneEncrypted)
          : '',
      };
    } else {
      // Masked for laboratory users
      const rawPhone = patient.phoneEncrypted ? this.cryptoService.decrypt(patient.phoneEncrypted) : '';
      contact = {
        maskedPhone: rawPhone ? this.cryptoService.maskPhone(rawPhone) : '',
      };
    }

    return {
      id: patient.id,
      mrn: patient.mrn,
      firstName: patient.firstName,
      lastName: patient.lastName,
      fullName: patient.fullName,
      dateOfBirth: patient.dateOfBirth,
      gender: patient.gender,
      bloodType: patient.bloodType,
      contact,
      knownAllergies: patient.knownAllergies,
      isActive: patient.isActive,
      createdAt: patient.createdAt,
    };
  }

  async update(id: string, dto: UpdatePatientDto) {
    const patient = await this.patientRepository.findOne({ where: { id } });
    if (!patient) {
      throw new NotFoundException(`Patient with ID ${id} not found`);
    }

    if (dto.firstName) patient.firstName = dto.firstName;
    if (dto.lastName) patient.lastName = dto.lastName;
    if (dto.dateOfBirth) patient.dateOfBirth = dto.dateOfBirth;
    if (dto.gender) patient.gender = dto.gender;
    if (dto.bloodType) patient.bloodType = dto.bloodType;
    if (dto.knownAllergies) patient.knownAllergies = dto.knownAllergies;

    if (dto.phoneNumber) {
      patient.phoneEncrypted = this.cryptoService.encrypt(dto.phoneNumber);
    }
    if (dto.email) {
      patient.emailEncrypted = this.cryptoService.encrypt(dto.email);
    }
    if (dto.address) {
      patient.addressEncrypted = this.cryptoService.encrypt(dto.address);
    }

    return await this.patientRepository.save(patient);
  }

  async softDelete(id: string) {
    const patient = await this.patientRepository.findOne({ where: { id } });
    if (!patient) {
      throw new NotFoundException(`Patient with ID ${id} not found`);
    }

    patient.isActive = false;
    patient.deletedAt = new Date();
    await this.patientRepository.save(patient);

    return { message: `Patient ${patient.mrn} soft-deleted successfully` };
  }
}

