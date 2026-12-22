import {
  BadRequestException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import * as bcrypt from 'bcryptjs';
import { PrismaService } from '../prisma/prisma.service';
import { CreateUserDto, UpdateUserDto } from './users.dto';

const userSelect = {
  id: true,
  email: true,
  fullName: true,
  role: true,
  isActive: true,
  createdAt: true,
  _count: { select: { assignedBrands: true, activities: true } },
};

@Injectable()
export class UsersService {
  constructor(private readonly prisma: PrismaService) {}

  list() {
    return this.prisma.user.findMany({
      select: userSelect,
      orderBy: [{ role: 'asc' }, { fullName: 'asc' }],
    });
  }

  async create(dto: CreateUserDto) {
    const email = dto.email.trim().toLowerCase();
    const existing = await this.prisma.user.findUnique({ where: { email } });
    if (existing) {
      throw new BadRequestException('Email này đã có tài khoản.');
    }
    const passwordHash = await bcrypt.hash(dto.password, 10);
    const user = await this.prisma.user.create({
      data: {
        email,
        fullName: dto.fullName.trim(),
        role: dto.role || 'EXECUTIVE',
        passwordHash,
      },
      select: userSelect,
    });
    return user;
  }

  async update(id: string, dto: UpdateUserDto, actingUserId: string) {
    const existing = await this.prisma.user.findUnique({ where: { id } });
    if (!existing) throw new NotFoundException('Không tìm thấy nhân sự.');

    if (id === actingUserId) {
      if (dto.isActive === false) {
        throw new BadRequestException('Bạn không thể tự khóa tài khoản của mình.');
      }
      if (dto.role && dto.role !== existing.role) {
        throw new BadRequestException('Bạn không thể tự đổi quyền của mình.');
      }
    }

    const activeAdmins = await this.prisma.user.count({
      where: { role: 'ADMIN', isActive: true },
    });
    if (
      existing.role === 'ADMIN' &&
      existing.isActive &&
      activeAdmins <= 1 &&
      (dto.isActive === false || (dto.role && dto.role !== 'ADMIN'))
    ) {
      throw new BadRequestException('Hệ thống cần ít nhất một quản trị viên đang hoạt động.');
    }

    const data: Record<string, unknown> = {};
    if (dto.fullName !== undefined) data.fullName = dto.fullName.trim();
    if (dto.role !== undefined) data.role = dto.role;
    if (dto.isActive !== undefined) data.isActive = dto.isActive;
    if (dto.password) data.passwordHash = await bcrypt.hash(dto.password, 10);

    return this.prisma.user.update({
      where: { id },
      data,
      select: userSelect,
    });
  }
}
