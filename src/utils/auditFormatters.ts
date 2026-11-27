export type AuditTone = 'success' | 'warning' | 'danger' | 'info' | 'neutral';

export type AuditIconKey =
  | 'check'
  | 'key'
  | 'alert'
  | 'building'
  | 'paw'
  | 'file'
  | 'settings'
  | 'user'
  | 'activity';

export interface AuditActionMeta {
  label: string;
  tone: AuditTone;
  icon: AuditIconKey;
}

export interface AuditLogRecord {
  id: number | string;
  actor_email: string;
  actor_name?: string;
  actor_role?: string;
  action: string;
  resource_type: string;
  resource_id?: string;
  resource_name?: string;
  metadata?: Record<string, any> | null;
  timestamp: string;
}

const ACTION_MAP: Record<string, AuditActionMeta> = {
  user_password_reset_initiated: { label: 'Password Reset Requested', tone: 'warning', icon: 'key' },
  user_activated: { label: 'Account Activated', tone: 'success', icon: 'check' },
  user_deactivated: { label: 'Account Deactivated', tone: 'danger', icon: 'alert' },
  user_login: { label: 'Account Login', tone: 'neutral', icon: 'user' },
  user_logout: { label: 'Account Logout', tone: 'neutral', icon: 'user' },
  shelter_registered: { label: 'Shelter Registered', tone: 'info', icon: 'building' },
  shelter_updated: { label: 'Shelter Updated', tone: 'info', icon: 'building' },
  shelter_profile_updated_by_owner: { label: 'Shelter Profile Updated', tone: 'info', icon: 'building' },
  shelter_verify: { label: 'Shelter Verified', tone: 'success', icon: 'check' },
  shelter_verified: { label: 'Shelter Verified', tone: 'success', icon: 'check' },
  shelter_unverify: { label: 'Shelter Unverified', tone: 'warning', icon: 'alert' },
  shelter_publish: { label: 'Shelter Published', tone: 'success', icon: 'check' },
  shelter_unpublish: { label: 'Shelter Unpublished', tone: 'warning', icon: 'alert' },
  shelter_activate: { label: 'Shelter Activated', tone: 'success', icon: 'check' },
  shelter_deactivate: { label: 'Shelter Deactivated', tone: 'danger', icon: 'alert' },
  shelter_suspend: { label: 'Shelter Suspended', tone: 'danger', icon: 'alert' },
  shelter_suspended: { label: 'Shelter Suspended', tone: 'danger', icon: 'alert' },
  shelter_reactivate: { label: 'Shelter Reactivated', tone: 'success', icon: 'check' },
  shelter_archive: { label: 'Shelter Archived', tone: 'neutral', icon: 'building' },
  shelter_unarchive: { label: 'Shelter Restored', tone: 'info', icon: 'building' },
  shelter_admin_created_and_assigned: { label: 'Shelter Admin Created & Assigned', tone: 'info', icon: 'user' },
  shelter_admin_assigned: { label: 'Shelter Admin Assigned', tone: 'info', icon: 'user' },
  shelter_admin_removed: { label: 'Shelter Admin Removed', tone: 'warning', icon: 'user' },
  animal_created: { label: 'Animal Added', tone: 'info', icon: 'paw' },
  animal_updated: { label: 'Animal Information Updated', tone: 'info', icon: 'paw' },
  animal_photo_updated: { label: 'Animal Photograph Updated', tone: 'info', icon: 'paw' },
  animal_archived: { label: 'Animal Archived', tone: 'neutral', icon: 'paw' },
  adoption_status_updated: { label: 'Adoption Progress Updated', tone: 'info', icon: 'file' },
  adoption_reviewed: { label: 'Adoption Application Reviewed', tone: 'info', icon: 'file' },
  adoption_approved: { label: 'Adoption Application Approved', tone: 'success', icon: 'check' },
  adoption_rejected: { label: 'Adoption Application Rejected', tone: 'danger', icon: 'alert' },
  adoption_progress_updated: { label: 'Adoption Progress Updated', tone: 'info', icon: 'file' },
  adoption_completed: { label: 'Adoption Completed', tone: 'success', icon: 'check' },
  stray_report_submitted: { label: 'Stray Report Submitted', tone: 'info', icon: 'alert' },
  guest_stray_report_submitted: { label: 'Guest Stray Report Submitted', tone: 'info', icon: 'alert' },
  reporter_contact_verified: { label: 'Reporter Contact Verified', tone: 'success', icon: 'check' },
  potential_duplicate_identified: { label: 'Potential Duplicate Identified', tone: 'warning', icon: 'alert' },
  stray_report_assigned: { label: 'Stray Report Assigned', tone: 'info', icon: 'building' },
  stray_report_updated: { label: 'Rescue Status Updated', tone: 'info', icon: 'activity' },
  stray_report_status_updated: { label: 'Rescue Status Updated', tone: 'info', icon: 'activity' },
  stray_report_rescue_updated: { label: 'Rescue Progress Updated', tone: 'success', icon: 'check' },
  animal_rescued: { label: 'Animal Successfully Rescued', tone: 'success', icon: 'check' },
  platform_settings_updated: { label: 'Platform Settings Updated', tone: 'warning', icon: 'settings' },
  shelter_contacted_admin: { label: 'Shelter Contacted Administrator', tone: 'info', icon: 'activity' },
  admin_replied_shelter: { label: 'Administrator Replied to Shelter', tone: 'info', icon: 'activity' },
  animal_add_requested: { label: 'Animal Listing Request Submitted', tone: 'info', icon: 'paw' },
  animal_update_requested: { label: 'Animal Information Update Requested', tone: 'info', icon: 'paw' },
  shelter_update_requested: { label: 'Shelter Information Update Requested', tone: 'info', icon: 'building' },
  animal_photo_update_requested: { label: 'Animal Photograph Update Requested', tone: 'info', icon: 'paw' },
  animal_removal_requested: { label: 'Animal Listing Removal Requested', tone: 'warning', icon: 'paw' },
};

export function getAuditActionMeta(action: string, metadata?: Record<string, any> | null): AuditActionMeta {
  if (action === 'stray_report_updated' || action === 'stray_report_rescue_updated') {
    if (metadata?.new_status === 'rescued') {
      return { label: 'Animal Successfully Rescued', tone: 'success', icon: 'check' };
    }
    if (metadata?.new_status === 'assigned') {
      return { label: 'Stray Report Assigned', tone: 'info', icon: 'building' };
    }
  }
  const found = ACTION_MAP[action];
  if (found) return found;
  const fallback = (action || 'system_activity')
    .replace(/_/g, ' ')
    .replace(/\b\w/g, (c) => c.toUpperCase());
  return { label: fallback, tone: 'neutral', icon: 'activity' };
}

export function formatAuditRole(role?: string): string {
  switch (role) {
    case 'platform_admin':
      return 'Platform Administrator';
    case 'shelter_admin':
      return 'Shelter Administrator';
    case 'adopter':
      return 'Regular Adopter';
    case 'system':
      return 'Automated System';
    case 'unavailable':
      return 'Account Unavailable';
    default:
      return role ? role.replace(/_/g, ' ') : 'Account';
  }
}

export function formatResourceType(resourceType?: string): string {
  switch (resourceType) {
    case 'User':
      return 'User Account';
    case 'Shelter':
      return 'Shelter';
    case 'Pet':
      return 'Animal Listing';
    case 'AdoptionInquiry':
      return 'Adoption Application';
    case 'StrayReport':
      return 'Stray Report';
    case 'PlatformSetting':
      return 'System Settings';
    default:
      return resourceType || 'System Record';
  }
}

export function formatAuditTimestamp(iso?: string, includeSeconds = false): { date: string; time: string } {
  if (!iso) return { date: '—', time: '' };
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return { date: '—', time: '' };
  const date = d.toLocaleDateString('en-US', {
    timeZone: 'Asia/Manila',
    month: 'long',
    day: 'numeric',
    year: 'numeric',
  });
  const time = d.toLocaleTimeString('en-US', {
    timeZone: 'Asia/Manila',
    hour: 'numeric',
    minute: '2-digit',
    second: includeSeconds ? '2-digit' : undefined,
    hour12: true,
  });
  return { date, time };
}

export function buildAuditDescription(log: AuditLogRecord): string {
  const meta = log.metadata && typeof log.metadata === 'object' ? log.metadata : {};
  const target = log.resource_name || meta.name || meta.target_email || meta.report_number || meta.reference_number || '';

  switch (log.action) {
    case 'user_password_reset_initiated':
      return `Initiated a password reset request for ${target || 'a user account'}.`;
    case 'user_activated':
      return `Activated user account ${target || ''}.`.trim();
    case 'user_deactivated':
      return `Deactivated user account ${target || ''}.`.trim();
    case 'shelter_registered':
      return `Registered a new shelter${target ? `: ${target}` : ''}.`;
    case 'shelter_updated':
    case 'shelter_profile_updated_by_owner':
      return `Updated shelter registration or profile details${target ? ` for ${target}` : ''}.`;
    case 'shelter_verify':
    case 'shelter_verified':
      return `Verified registered shelter${target ? ` ${target}` : ''}.`;
    case 'shelter_unverify':
      return `Marked shelter${target ? ` ${target}` : ''} as unverified.`;
    case 'shelter_publish':
      return `Published shelter${target ? ` ${target}` : ''} to the public directory.`;
    case 'shelter_unpublish':
      return `Unpublished shelter${target ? ` ${target}` : ''} from public discovery.`;
    case 'shelter_suspend':
    case 'shelter_suspended':
      return `Suspended shelter${target ? ` ${target}` : ''}${meta.reason ? ` (Reason: ${meta.reason})` : ''}.`;
    case 'shelter_reactivate':
      return `Reactivated shelter${target ? ` ${target}` : ''} and restored visibility.`;
    case 'shelter_archive':
      return `Archived shelter${target ? ` ${target}` : ''}.`;
    case 'shelter_admin_created_and_assigned':
      return `Created and assigned shelter administrator ${meta.assigned_user || ''} to ${meta.shelter || target || 'shelter'}.`;
    case 'shelter_admin_assigned':
      return `Assigned shelter administrator ${meta.assigned_user || ''} to ${meta.shelter || target || 'shelter'}.`;
    case 'shelter_admin_removed':
      return `Removed shelter administrator ${meta.removed_user || ''} from ${meta.shelter || target || 'shelter'}.`;
    case 'animal_created':
      return `Added animal listing${target ? ` "${target}"` : ''}${meta.shelter ? ` under ${meta.shelter}` : ''}.`;
    case 'animal_updated':
      return `Updated animal listing${target ? ` "${target}"` : ''}.`;
    case 'animal_archived':
      return `Archived animal listing${target ? ` "${target}"` : ''}.`;
    case 'adoption_status_updated':
      return `Updated adoption application ${meta.reference_number || target || ''} status${meta.new_status ? ` to ${String(meta.new_status).replace(/_/g, ' ')}` : ''}.`;
    case 'stray_report_submitted':
      return `Submitted stray report ${meta.report_number || target}.`;
    case 'guest_stray_report_submitted':
      return `Guest reporter submitted stray report ${meta.report_number || target}.`;
    case 'reporter_contact_verified':
      return `Verified reporter contact email for stray report ${meta.report_number || target}.`;
    case 'potential_duplicate_identified':
      return `Flagged stray report ${meta.report_number || target} as a potential duplicate for admin review.`;
    case 'stray_report_updated':
    case 'stray_report_rescue_updated':
      if (meta.new_status === 'rescued') {
        return `Confirmed that the stray animal in report ${meta.report_number || target} was successfully rescued.`;
      }
      if (meta.new_status === 'assigned' && meta.assigned_organization) {
        return `Assigned stray report ${meta.report_number || target} to ${meta.assigned_organization}.`;
      }
      return `Updated stray report ${meta.report_number || target} status${meta.new_status ? ` to ${String(meta.new_status).replace(/_/g, ' ')}` : ''}.`;
    case 'platform_settings_updated':
      return 'Updated SurFur platform contact and onboarding configuration.';
    default: {
      const metaLabel = getAuditActionMeta(log.action, meta).label;
      return target ? `${metaLabel} on ${target}.` : `${metaLabel}.`;
    }
  }
}

export function getInitials(name?: string): string {
  if (!name) return 'SY';
  const parts = name.trim().split(/\s+/);
  if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase();
  return `${parts[0][0]}${parts[parts.length - 1][0]}`.toUpperCase();
}

