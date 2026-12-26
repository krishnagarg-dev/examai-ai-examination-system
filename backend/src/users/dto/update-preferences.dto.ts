import { IsBoolean } from 'class-validator';

export class UpdatePreferencesDto {
  @IsBoolean()
  emailNotifications: boolean;

  @IsBoolean()
  examReminders: boolean;

  @IsBoolean()
  soundAlerts: boolean;
}