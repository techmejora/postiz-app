import { CreateOrgUserDto } from '@gitroom/nestjs-libraries/dtos/auth/create.org.user.dto';
import { HttpException, Injectable } from '@nestjs/common';
import { OrganizationRepository } from '@gitroom/nestjs-libraries/database/prisma/organizations/organization.repository';
import { NotificationService } from '@gitroom/nestjs-libraries/database/prisma/notifications/notification.service';
import { AddTeamMemberDto } from '@gitroom/nestjs-libraries/dtos/settings/add.team.member.dto';
import { AdminAddTeamMemberDto } from '@gitroom/nestjs-libraries/dtos/settings/admin.add.team.member.dto';
import { pricing } from '@gitroom/nestjs-libraries/database/prisma/subscriptions/pricing';
import { AuthService } from '@gitroom/helpers/auth/auth.service';
import dayjs from 'dayjs';
import { makeId } from '@gitroom/nestjs-libraries/services/make.is';
import { Organization, ShortLinkPreference, User } from '@prisma/client';
import { AutopostService } from '@gitroom/nestjs-libraries/database/prisma/autopost/autopost.service';
import { PostsRepository } from '@gitroom/nestjs-libraries/database/prisma/posts/posts.repository';
import { TemporalService } from 'nestjs-temporal-core';
import { TypedSearchAttributes } from '@temporalio/common';
import {
  organizationId as organizationIdSearch,
  postId as postIdSearchParam,
} from '@gitroom/nestjs-libraries/temporal/temporal.search.attribute';
import { billingLimitsApply } from '@gitroom/helpers/utils/billing.enabled';

@Injectable()
export class OrganizationService {
  constructor(
    private _organizationRepository: OrganizationRepository,
    private _notificationsService: NotificationService,
    private _postsRepository: PostsRepository,
    private _temporalService: TemporalService
  ) {}
  async createOrgAndUser(
    body: Omit<CreateOrgUserDto, 'providerToken'> & { providerId?: string },
    ip: string,
    userAgent: string
  ) {
    return this._organizationRepository.createOrgAndUser(
      body,
      this._notificationsService.hasEmailProvider(),
      ip,
      userAgent
    );
  }

  async getCount() {
    return this._organizationRepository.getCount();
  }

  async createMaxUser(id: string, name: string, saasName: string, email: string) {
    return this._organizationRepository.createMaxUser(id, name, saasName, email);
  }

  addUserToOrg(
    userId: string,
    id: string,
    orgId: string,
    role: 'USER' | 'ADMIN'
  ) {
    return this._organizationRepository.addUserToOrg(userId, id, orgId, role);
  }

  getOrgById(id: string) {
    return this._organizationRepository.getOrgById(id);
  }

  getSchedulingFlags(id: string) {
    return this._organizationRepository.getSchedulingFlags(id);
  }

  setComplimentary(id: string, complimentary: boolean) {
    return this._organizationRepository.setComplimentary(id, complimentary);
  }

  expireGrace(id: string) {
    return this._organizationRepository.expireGrace(id);
  }

  setComplimentaryByEmail(email: string, complimentary: boolean) {
    return this._organizationRepository
      .findOrgIdsByEmail(email)
      .then(async (rows) => {
        const ids = [...new Set(rows.map((row) => row.organizationId))];
        for (const id of ids) {
          await this._organizationRepository.setComplimentary(id, complimentary);
        }
        return { updated: ids.length, complimentary };
      });
  }

  getPostsPaused(id: string) {
    return this.getSchedulingFlags(id).then((flags) => ({
      postsPaused: !!flags?.postsPaused,
    }));
  }

  // Future queued posts are taken off their current workflow so a workflow
  // that is already sleeping cannot publish while the organization is paused.
  // Resuming starts the current workflow version for every queued root post.
  async setPostsPaused(orgId: string, paused: boolean) {
    await this._organizationRepository.setPostsPaused(orgId, paused);
    const posts = await this._postsRepository.queueRoots(orgId, paused);
    for (const post of posts) {
      try {
        const client = this._temporalService.client.getRawClient();
        if (!client) {
          continue;
        }
        if (paused) {
          await client.workflow.getHandle(`post_${post.id}`).terminate(
            'organization paused scheduled posts'
          );
          continue;
        }
        await client.workflow.signalWithStart('postWorkflowV113', {
          workflowId: `post_${post.id}`,
          taskQueue: 'main',
          signal: 'poke',
          workflowIdConflictPolicy: 'USE_EXISTING',
          signalArgs: [],
          args: [
            {
              taskQueue: post.integration.providerIdentifier
                .split('-')[0]
                .toLowerCase(),
              postId: post.id,
              organizationId: orgId,
            },
          ],
          typedSearchAttributes: new TypedSearchAttributes([
            { key: postIdSearchParam, value: post.id },
            { key: organizationIdSearch, value: orgId },
          ]),
        });
      } catch (err) {}
    }
    return { postsPaused: paused };
  }

  getOrgByIdWithSubscription(id: string) {
    return this._organizationRepository.getOrgByIdWithSubscription(id);
  }

  getAccountOverview(orgId: string) {
    return this._organizationRepository.getAccountOverview(orgId);
  }

  getOrgByApiKey(api: string) {
    return this._organizationRepository.getOrgByApiKey(api);
  }

  async canUseSuperAdminApi(orgId: string) {
    const [superAdmin, privilegedOther] = await Promise.all([
      this._organizationRepository.getSuperAdminUser(orgId),
      this._organizationRepository.getPrivilegedNonSuperAdminUser(orgId),
    ]);

    return !!superAdmin && !privilegedOther;
  }

  // Admins see the API key, except in an organization of a platform super
  // admin: once no other admin is left that key becomes the super-admin API
  // (every organization), and an admin who copied it would keep it after
  // leaving
  async canSeeApiKey(
    orgId: string,
    isSuperAdmin: boolean,
    role: 'USER' | 'ADMIN' | 'SUPERADMIN'
  ) {
    if (role !== 'SUPERADMIN' && role !== 'ADMIN') {
      return false;
    }

    if (isSuperAdmin || role === 'SUPERADMIN') {
      return true;
    }

    return !(await this._organizationRepository.getSuperAdminUser(orgId));
  }

  getUserOrg(id: string) {
    return this._organizationRepository.getUserOrg(id);
  }

  getOrgsByUserId(userId: string) {
    return this._organizationRepository.getOrgsByUserId(userId);
  }

  updateApiKey(orgId: string) {
    return this._organizationRepository.updateApiKey(orgId);
  }

  getTeam(orgId: string) {
    return this._organizationRepository.getTeam(orgId);
  }

  async setStreak(organizationId: string, type: 'start' | 'end') {
    return this._organizationRepository.setStreak(organizationId, type);
  }

  async getLastPublishDate(organizationId: string) {
    return this._organizationRepository.getLastPublishDate(organizationId);
  }

  getOrgByCustomerId(customerId: string) {
    return this._organizationRepository.getOrgByCustomerId(customerId);
  }

  private async assertSeatAvailable(org: Organization) {
    if (!billingLimitsApply(org)) {
      return;
    }
    const tier =
      // @ts-ignore
      org?.subscription?.subscriptionTier || 'FREE';
    const seats = pricing[tier]?.seats;
    if (!seats) {
      return;
    }
    const team = await this.getTeam(org.id);
    if ((team?.users?.length || 0) >= seats) {
      throw new HttpException(`This plan includes ${seats} users`, 400);
    }
  }

  async inviteTeamMember(org: Organization, user: User, body: AddTeamMemberDto) {
    await this.assertSeatAvailable(org);
    const timeLimit = dayjs().add(2, 'day').format('YYYY-MM-DD HH:mm:ss');
    const id = makeId(5);
    // only the invite fields, the body can carry undeclared properties
    const url =
      process.env.FRONTEND_URL +
      `/?org=${AuthService.signJWT({
        email: body.email,
        role: body.role,
        orgId: org.id,
        timeLimit,
        id,
      })}`;
    if (body.sendEmail) {
      const inviter = user.name
        ? `${user.name} (${user.email})`
        : user.email;
      try {
        await this._notificationsService.sendEmail(
          body.email,
          `${user.name || user.email} invited you to join "${org.name}"`,
          `${inviter} has invited you to join the "${org.name}" team.<br /><a href="${url}">Accept the invitation</a> to get started.<br />The link will expire in 2 days.`
        );
      } catch (err) {
        console.error('Could not send the team invitation email:', err);
        return { url, emailFailed: true };
      }
    }
    return { url };
  }

  async addTeamMemberByEmail(org: Organization, body: AdminAddTeamMemberDto) {
    const tier =
      // @ts-ignore
      org?.subscription?.subscriptionTier ||
      (!billingLimitsApply(org) ? 'ULTIMATE' : 'FREE');

    if (!pricing[tier].team_members) {
      throw new HttpException(
        'The organization plan does not include team members',
        400
      );
    }
    await this.assertSeatAvailable(org);

    const users = await this._organizationRepository.getUsersByEmail(
      body.email
    );
    if (!users.length) {
      throw new HttpException('No Mejora Social account found for this email', 400);
    }

    if (users.length > 1) {
      throw new HttpException(
        'Multiple accounts exist for this email (different login providers)',
        400
      );
    }

    const [user] = users;

    const userOrgs = await this._organizationRepository.getOrgsByUserId(
      user.id
    );
    if (userOrgs.some((current) => current.id === org.id)) {
      throw new HttpException(
        'User is already a member of this organization',
        400
      );
    }

    const added = await this._organizationRepository.addUserToOrg(
      user.id,
      makeId(5),
      org.id,
      body.role as 'USER' | 'ADMIN'
    );

    if (!added) {
      throw new HttpException(
        'Could not add the user to the organization',
        400
      );
    }

    return { added: true };
  }

  async updateTeamMemberRole(
    org: Organization,
    userId: string,
    role: 'USER' | 'ADMIN'
  ) {
    // @ts-ignore
    if (org.users[0].role !== 'SUPERADMIN') {
      throw new HttpException(
        'Only the super admin can change team member roles',
        400
      );
    }

    const team = await this._organizationRepository.getTeam(org.id);
    const member = team?.users?.find((u) => u.user.id === userId);
    if (!member) {
      throw new HttpException('User is not part of this organization', 400);
    }

    if (member.role === 'SUPERADMIN') {
      throw new HttpException('The super admin role cannot be changed', 400);
    }

    if (member.role === role) {
      return { role };
    }

    await this._organizationRepository.updateTeamMemberRole(
      org.id,
      userId,
      role
    );

    try {
      await this._notificationsService.sendEmail(
        member.user.email,
        'Your role has been changed',
        `Your role in the organization "${org.name}" has been changed to ${
          role === 'ADMIN' ? 'Admin' : 'User'
        }.`
      );
    } catch (err) {
      console.error('Could not send the role change email:', err);
      return { role, emailFailed: true };
    }

    return { role };
  }

  async deleteTeamMember(org: Organization, userId: string) {
    const userOrgs = await this._organizationRepository.getOrgsByUserId(userId);
    const findOrgToDelete = userOrgs.find((orgUser) => orgUser.id === org.id);
    if (!findOrgToDelete) {
      throw new Error('User is not part of this organization');
    }

    // @ts-ignore
    const myRole = org.users[0].role;
    const userRole = findOrgToDelete.users[0].role;
    const myLevel = myRole === 'USER' ? 0 : myRole === 'ADMIN' ? 1 : 2;
    const userLevel = userRole === 'USER' ? 0 : userRole === 'ADMIN' ? 1 : 2;

    if (myLevel < userLevel) {
      throw new Error('You do not have permission to delete this user');
    }

    return this._organizationRepository.deleteTeamMember(org.id, userId);
  }

  disableOrEnableNonSuperAdminUsers(orgId: string, disable: boolean) {
    return this._organizationRepository.disableOrEnableNonSuperAdminUsers(
      orgId,
      disable
    );
  }

  getShortlinkPreference(orgId: string) {
    return this._organizationRepository.getShortlinkPreference(orgId);
  }

  updateShortlinkPreference(orgId: string, shortlink: ShortLinkPreference) {
    return this._organizationRepository.updateShortlinkPreference(
      orgId,
      shortlink
    );
  }
}
