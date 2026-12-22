import { Injectable } from '@nestjs/common';
import { Channel, ContactConfidence, Prisma } from '@prisma/client';
import { AuthUser } from '../auth/current-user.decorator';
import {
  currentMonth,
  isValidMonth,
  monthEndDate,
  monthRange,
  shiftMonth,
} from '../common/utils';
import { PrismaService } from '../prisma/prisma.service';

const OUTREACH_CHANNELS: Channel[] = ['EMAIL', 'LINKEDIN', 'PORTAL'];
const REPLY_STAGES = [
  'REPLIED',
  'MEETING_BOOKED',
  'RFQ_SENT',
  'SAMPLE_SENT',
  'WON',
];
const RFQ_STAGES = ['RFQ_SENT', 'SAMPLE_SENT'];

type ActivityWithUser = Prisma.ActivityGetPayload<{
  include: { user: { select: { id: true; fullName: true } } };
}>;

interface Dataset {
  brands: any[];
  factories: any[];
  brandFactories: any[];
  contacts: any[];
  activities: ActivityWithUser[];
  users: any[];
  snapshots: any[];
}

@Injectable()
export class DashboardService {
  constructor(private readonly prisma: PrismaService) {}

  async getDashboard(rawMonth: string | undefined, user: AuthUser) {
    const month = isValidMonth(rawMonth) ? rawMonth : currentMonth();
    const now = new Date();
    const data = await this.loadDataset();
    const isAdmin = user.role === 'ADMIN';
    const targetNames = this.buildTargetNames(data.brands, data.factories);
    const team = isAdmin ? this.buildTeam(data, month) : [];
    const overdue = this.buildOverdue(data, targetNames, isAdmin ? null : user.id, now);
    const recent = (
      isAdmin
        ? data.activities
        : data.activities.filter((item) => item.userId === user.id)
    )
      .slice()
      .sort((a, b) => b.createdAt.getTime() - a.createdAt.getTime())
      .slice(0, 8)
      .map((item) => ({
        id: item.id,
        targetType: item.targetType,
        targetId: item.targetId,
        targetName: targetNames.get(`${item.targetType}:${item.targetId}`) || '—',
        channel: item.channel,
        stage: item.stage,
        note: item.note,
        createdAt: item.createdAt,
        user: item.user,
        nextFollowUpDate: item.nextFollowUpDate,
      }));

    const pendingApprovals = data.brands
      .filter(
        (brand) =>
          brand.priorityTrack !== 'WATCHLIST' && brand.priorityApproved === false,
      )
      .map((brand) => ({
        id: brand.id,
        name: brand.name,
        slug: brand.slug,
        priorityTrack: brand.priorityTrack,
        firstSeenMonth: brand.firstSeenMonth,
        assignedTo: brand.assignedTo,
      }))
      .slice(0, 8);

    const monthList = Array.from({ length: 8 }, (_, index) =>
      shiftMonth(currentMonth(now), index - 7),
    );
    const months = monthList.map((item) => {
      const snapshot = data.snapshots.find((s) => s.month === item);
      if (snapshot && item !== currentMonth(now)) {
        return {
          month: item,
          totalBrands: snapshot.totalBrands,
          newBrandsCount: snapshot.newBrandsCount,
          totalFactories: snapshot.totalFactories,
          totalContacts: snapshot.totalContacts,
          outreachSent: snapshot.outreachSent,
          replies: snapshot.replies,
          rfqCount: snapshot.rfqCount,
        };
      }
      return this.computeMonthMetrics(data, item);
    });

    const snapshot = data.snapshots.find((s) => s.month === month);
    const stats =
      snapshot && month !== currentMonth(now)
        ? this.statsFromSnapshot(data, snapshot, month)
        : this.buildStats(data, month, overdue.length);

    return {
      month,
      isAdmin,
      stats,
      funnel: this.buildFunnel(data, month),
      months,
      team,
      overdue,
      recent,
      pendingApprovals: isAdmin ? pendingApprovals : [],
      stageCounts: this.buildStageCounts(data, month),
    };
  }

  async captureSnapshot(month: string) {
    const data = await this.loadDataset();
    const metrics = this.computeMonthMetrics(data, month);
    const validContacts = data.contacts.filter(
      (contact) =>
        contact.createdAt < monthRange(month).end &&
        contact.isVerified &&
        ['HIGH', 'MEDIUM'].includes(contact.confidence),
    ).length;
    const payload = {
      totalBrands: metrics.totalBrands,
      newBrandsCount: metrics.newBrandsCount,
      totalFactories: metrics.totalFactories,
      totalContacts: metrics.totalContacts,
      validContacts,
      outreachSent: metrics.outreachSent,
      replies: metrics.replies,
      rfqCount: metrics.rfqCount,
    };
    return this.prisma.monthlySnapshot.upsert({
      where: { month },
      create: { month, ...payload },
      update: payload,
    });
  }

  async getMonthlyRows(month: string) {
    return this.prisma.brand.findMany({
      where: { firstSeenMonth: month },
      include: {
        assignedTo: { select: { fullName: true, email: true } },
        _count: { select: { factories: true, contacts: true } },
      },
      orderBy: { name: 'asc' },
    });
  }

  async loadDataset(): Promise<Dataset> {
    const [brands, factories, brandFactories, contacts, activities, users, snapshots] =
      await this.prisma.$transaction([
        this.prisma.brand.findMany({
          include: {
            assignedTo: { select: { id: true, fullName: true, email: true } },
            _count: { select: { factories: true, contacts: true } },
          },
          orderBy: { name: 'asc' },
        }),
        this.prisma.factory.findMany({
          select: {
            id: true,
            name: true,
            province: true,
            createdAt: true,
          },
        }),
        this.prisma.brandFactory.findMany(),
        this.prisma.contact.findMany({
          select: {
            id: true,
            brandId: true,
            factoryId: true,
            confidence: true,
            isVerified: true,
            createdAt: true,
          },
        }),
        this.prisma.activity.findMany({
          include: { user: { select: { id: true, fullName: true } } },
          orderBy: { createdAt: 'desc' },
        }),
        this.prisma.user.findMany({
          where: { isActive: true },
          select: { id: true, fullName: true, email: true, role: true },
          orderBy: { fullName: 'asc' },
        }),
        this.prisma.monthlySnapshot.findMany({ orderBy: { month: 'asc' } }),
      ]);
    return {
      brands,
      factories,
      brandFactories,
      contacts,
      activities,
      users,
      snapshots,
    };
  }

  private buildTargetNames(brands: any[], factories: any[]) {
    const map = new Map<string, string>();
    for (const brand of brands) map.set(`BRAND:${brand.id}`, brand.name);
    for (const factory of factories) map.set(`FACTORY:${factory.id}`, factory.name);
    return map;
  }

  private computeMonthMetrics(data: Dataset, month: string) {
    const { start, end } = monthRange(month);
    const brandsAsOf = data.brands.filter(
      (brand) =>
        brand.firstSeenMonth <= month &&
        brand.createdAt.getTime() < end.getTime() + 24 * 60 * 60 * 1000,
    );
    const monthActivities = data.activities.filter(
      (item) => item.createdAt >= start && item.createdAt < end,
    );
    return {
      month,
      totalBrands: brandsAsOf.length,
      newBrandsCount: brandsAsOf.filter((brand) => brand.firstSeenMonth === month)
        .length,
      totalFactories: data.factories.filter((item) => item.createdAt < end).length,
      totalContacts: data.contacts.filter((item) => item.createdAt < end).length,
      outreachSent: monthActivities.filter((item) =>
        OUTREACH_CHANNELS.includes(item.channel),
      ).length,
      replies: monthActivities.filter((item) => item.stage === 'REPLIED').length,
      rfqCount: monthActivities.filter((item) => RFQ_STAGES.includes(item.stage))
        .length,
    };
  }

  private buildStats(data: Dataset, month: string, overdueCount: number) {
    const { start, end } = monthRange(month);
    const brandsAsOf = data.brands.filter((brand) => brand.firstSeenMonth <= month);
    const monthActivities = data.activities.filter(
      (item) => item.createdAt >= start && item.createdAt < end,
    );
    const validBrandIds = this.validContactBrandIds(data);
    const mappedFactoryIds = new Set(data.brandFactories.map((link) => link.factoryId));
    const outreachBrandIds = new Set(
      data.activities
        .filter(
          (item) =>
            item.targetType === 'BRAND' &&
            OUTREACH_CHANNELS.includes(item.channel) &&
            item.createdAt < end,
        )
        .map((item) => item.targetId),
    );
    return {
      totalBrands: brandsAsOf.length,
      newBrandsMonth: brandsAsOf.filter((brand) => brand.firstSeenMonth === month)
        .length,
      mappedFactories: mappedFactoryIds.size,
      mappedBrands: data.brands.filter((brand) => brand._count.factories > 0).length,
      totalFactories: data.factories.length,
      totalContacts: data.contacts.length,
      validContacts: data.contacts.filter(
        (item) =>
          item.isVerified && ['HIGH', 'MEDIUM'].includes(item.confidence),
      ).length,
      validContactBrands: validBrandIds.size,
      validContactRate:
        brandsAsOf.length > 0
          ? Math.round((brandsAsOf.filter((b) => validBrandIds.has(b.id)).length / brandsAsOf.length) * 100)
          : 0,
      outreachBrands: brandsAsOf.filter((brand) => outreachBrandIds.has(brand.id))
        .length,
      outreachSent: monthActivities.filter((item) =>
        OUTREACH_CHANNELS.includes(item.channel),
      ).length,
      replies: monthActivities.filter((item) => item.stage === 'REPLIED').length,
      rfqCount: monthActivities.filter((item) => RFQ_STAGES.includes(item.stage))
        .length,
      wonCount: brandsAsOf.filter((brand) => brand.status === 'WON').length,
      overdueFollowUps: overdueCount,
      pendingPriorityApprovals: brandsAsOf.filter(
        (brand) =>
          brand.priorityTrack !== 'WATCHLIST' && brand.priorityApproved === false,
      ).length,
      activeExecutives: data.users.filter((user) => user.role === 'EXECUTIVE').length,
    };
  }

  private statsFromSnapshot(data: Dataset, snapshot: any, month: string) {
    const live = this.buildStats(data, month, 0);
    return {
      ...live,
      totalBrands: snapshot.totalBrands,
      newBrandsMonth: snapshot.newBrandsCount,
      totalFactories: snapshot.totalFactories,
      totalContacts: snapshot.totalContacts,
      validContacts: snapshot.validContacts,
      outreachSent: snapshot.outreachSent,
      replies: snapshot.replies,
      rfqCount: snapshot.rfqCount,
    };
  }

  private validContactBrandIds(data: Dataset) {
    const brandFactoryMap = new Map<string, string[]>();
    for (const link of data.brandFactories) {
      const list = brandFactoryMap.get(link.brandId) || [];
      list.push(link.factoryId);
      brandFactoryMap.set(link.brandId, list);
    }
    const validFactoryIds = new Set(
      data.contacts
        .filter(
          (item) =>
            item.isVerified &&
            ['HIGH', 'MEDIUM'].includes(item.confidence) &&
            item.factoryId,
        )
        .map((item) => item.factoryId),
    );
    const result = new Set<string>();
    for (const brand of data.brands) {
      const own = data.contacts.some(
        (contact) =>
          contact.brandId === brand.id &&
          contact.isVerified &&
          ['HIGH', 'MEDIUM'].includes(contact.confidence),
      );
      const throughFactory = (brandFactoryMap.get(brand.id) || []).some((id) =>
        validFactoryIds.has(id),
      );
      if (own || throughFactory) result.add(brand.id);
    }
    return result;
  }

  private buildFunnel(data: Dataset, month: string) {
    const { end } = monthRange(month);
    const brandsAsOf = data.brands.filter((brand) => brand.firstSeenMonth <= month);
    const validContactBrands = this.validContactBrandIds(data);
    const mappedBrandIds = new Set(data.brandFactories.map((link) => link.brandId));
    const outreachBrandIds = new Set(
      data.activities
        .filter(
          (item) =>
            item.targetType === 'BRAND' &&
            OUTREACH_CHANNELS.includes(item.channel) &&
            item.createdAt < end,
        )
        .map((item) => item.targetId),
    );
    const replyBrandIds = new Set(
      brandsAsOf
        .filter(
          (brand) =>
            ['REPLIED', 'RFQ', 'WON'].includes(brand.status) ||
            data.activities.some(
              (item) =>
                item.targetType === 'BRAND' &&
                item.targetId === brand.id &&
                item.createdAt < end &&
                REPLY_STAGES.includes(item.stage),
            ),
        )
        .map((brand) => brand.id),
    );
    const rfqBrandIds = new Set(
      brandsAsOf
        .filter(
          (brand) =>
            ['RFQ', 'WON'].includes(brand.status) ||
            data.activities.some(
              (item) =>
                item.targetType === 'BRAND' &&
                item.targetId === brand.id &&
                item.createdAt < end &&
                RFQ_STAGES.includes(item.stage),
            ),
        )
        .map((brand) => brand.id),
    );
    return [
      { key: 'new', label: 'Thương hiệu mới', value: brandsAsOf.length },
      {
        key: 'mapped',
        label: 'Đã map nhà máy',
        value: brandsAsOf.filter((brand) => mappedBrandIds.has(brand.id)).length,
      },
      {
        key: 'verified',
        label: 'Đầu mối hợp lệ',
        value: brandsAsOf.filter((brand) => validContactBrands.has(brand.id)).length,
      },
      {
        key: 'outreach',
        label: 'Đã tiếp cận',
        value: brandsAsOf.filter((brand) => outreachBrandIds.has(brand.id)).length,
      },
      {
        key: 'reply',
        label: 'Đã phản hồi',
        value: brandsAsOf.filter((brand) => replyBrandIds.has(brand.id)).length,
      },
      {
        key: 'rfq',
        label: 'RFQ / Cơ hội',
        value: brandsAsOf.filter((brand) => rfqBrandIds.has(brand.id)).length,
      },
    ];
  }

  private buildStageCounts(data: Dataset, month: string) {
    const { end } = monthRange(month);
    const brandsAsOf = data.brands.filter((brand) => brand.firstSeenMonth <= month);
    const counts: Record<string, number> = {};
    for (const brand of brandsAsOf) {
      counts[brand.status] = (counts[brand.status] || 0) + 1;
    }
    return Object.entries(counts).map(([status, count]) => ({ status, count }));
  }

  private buildTeam(data: Dataset, month: string) {
    const { start, end } = monthRange(month);
    return data.users
      .filter((user) => user.role === 'EXECUTIVE')
      .map((user) => {
        const assigned = data.brands.filter(
          (brand) => brand.assignedToId === user.id,
        );
        const activities = data.activities.filter(
          (item) =>
            item.userId === user.id && item.createdAt >= start && item.createdAt < end,
        );
        const last = data.activities.find((item) => item.userId === user.id);
        return {
          id: user.id,
          fullName: user.fullName,
          email: user.email,
          assignedBrands: assigned.length,
          newBrands: assigned.filter((brand) => brand.firstSeenMonth === month).length,
          mappedBrands: assigned.filter((brand) => brand._count.factories > 0).length,
          outreachSent: activities.filter((item) =>
            OUTREACH_CHANNELS.includes(item.channel),
          ).length,
          totalActivities: activities.length,
          replies: activities.filter((item) => item.stage === 'REPLIED').length,
          rfqCount: activities.filter((item) => RFQ_STAGES.includes(item.stage))
            .length,
          lastActivityAt: last?.createdAt || null,
        };
      })
      .sort(
        (a, b) =>
          b.outreachSent + b.rfqCount * 2 - (a.outreachSent + a.rfqCount * 2),
      );
  }

  private buildOverdue(
    data: Dataset,
    targetNames: Map<string, string>,
    onlyUserId: string | null,
    now: Date,
  ) {
    const latestByTarget = new Map<string, ActivityWithUser>();
    for (const activity of data.activities) {
      const key = `${activity.targetType}:${activity.targetId}`;
      if (!latestByTarget.has(key)) latestByTarget.set(key, activity);
    }
    return Array.from(latestByTarget.values())
      .filter(
        (activity) =>
          activity.nextFollowUpDate &&
          activity.nextFollowUpDate.getTime() < now.getTime() &&
          (!onlyUserId || activity.userId === onlyUserId) &&
          !['WON', 'LOST'].includes(activity.stage),
      )
      .map((activity) => ({
        id: activity.id,
        targetType: activity.targetType,
        targetId: activity.targetId,
        targetName:
          targetNames.get(`${activity.targetType}:${activity.targetId}`) || '—',
        stage: activity.stage,
        channel: activity.channel,
        note: activity.note,
        nextFollowUpDate: activity.nextFollowUpDate,
        user: activity.user,
      }))
      .sort(
        (a, b) =>
          new Date(a.nextFollowUpDate!).getTime() -
          new Date(b.nextFollowUpDate!).getTime(),
      );
  }
}
