import {Controller, Get} from '@nestjs/common';
import {CurrentUser} from '../identity/current-user.decorator';
import {AuthUser} from '../identity/jwt-auth.guard';
import {NotificationsService} from './notifications.service';

@Controller('notifications')
export class NotificationsController {
  constructor(private readonly notifications: NotificationsService) {}

  @Get('mine')
  mine(@CurrentUser() user: AuthUser) {
    return this.notifications.mine(user.id);
  }
}
