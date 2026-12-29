import type { Operation } from '../../api/observability';

// These labels describe retained attempts, never device receipt or current registration state.
export function deliveryStatus(status: string) {
  if (status === 'delivered') return 'Provider accepted';
  const words = status.replaceAll('_', ' ');
  return words.charAt(0).toUpperCase() + words.slice(1);
}

const providers = new Map([
  ['fcm', 'Android (FCM)'],
  ['web_push', 'Web Push'],
  ['apns', 'Apple (APNs)'],
  ['wns', 'Windows (WNS)'],
]);

export function providerLabel(provider: string) {
  return providers.get(provider) ?? 'Unknown provider';
}

export function attemptProviderLabel({
  provider,
  status,
  errorCode,
}: Pick<Operation, 'provider' | 'status' | 'errorCode'>) {
  if (
    status === 'skipped' &&
    (!provider || provider === 'unknown') &&
    (errorCode === 'preferences_disabled' || errorCode === 'no_active_endpoints')
  ) {
    return 'No provider contacted';
  }
  return provider ? providerLabel(provider) : null;
}

const reasons = new Map([
  ['fcm_unregistered', 'Android registration no longer valid'],
  ['fcm_sender_id_mismatch', 'Firebase sender mismatch'],
  ['fcm_invalid_argument', 'Invalid Firebase request'],
  ['fcm_invalid_request', 'Firebase rejected the message'],
  ['fcm_408', 'Firebase request timed out'],
  ['subscription_gone', 'Browser subscription no longer valid'],
  ['subscription_rejected', 'Web Push request rejected'],
  ['invalid_subscription', 'Invalid browser subscription'],
  ['web_push_invalid_request', 'Web Push message too large'],
  ['web_push_auth', 'Web Push authentication failed'],
  ['web_push_408', 'Web Push request timed out'],
  ['web_push_429', 'Web Push rate limit reached'],
  ['wns_408', 'Windows push request timed out'],
  ['wns_413', 'Windows push message too large'],
  ['no_active_endpoints', 'No active devices'],
  ['preferences_disabled', 'Push reminders turned off'],
  ['provider_unavailable', 'Provider unavailable'],
  ['provider_exception', 'Provider request failed'],
  ['transient_delivery_failure', 'Temporary delivery failure'],
  ['delivery_failed', 'No provider accepted the reminder'],
  ['delivery_unconfirmed', 'No retained delivery evidence'],
  ['reminder_delivery_expired', 'Delivery window closed'],
  ['reminder_ineligible', 'Task no longer eligible'],
  ['workspace_archived', 'Workspace archived'],
  ['workspace_archived_during_processing', 'Workspace archived during processing'],
  ['workspace_restore_expired', 'Workspace restored after the reminder expired'],
  ['workspace_restore_ineligible', 'Reminder ineligible after workspace restore'],
  ['workspace_not_found', 'Workspace unavailable'],
  ['endpoint_gone', 'Registration no longer valid'],
  ['BadDeviceToken', 'Invalid Apple device token'],
  ['DeviceTokenNotForTopic', 'Apple app and token mismatch'],
  ['apns_invalid_request', 'Apple rejected the message'],
  ['apns_408', 'Apple push request timed out'],
  ['Forbidden', 'Apple denied the provider request'],
  ['ExpiredProviderToken', 'Apple provider token expired'],
  ['Unregistered', 'Apple registration no longer valid'],
  ['TooManyRequests', 'Apple rate limit reached'],
  ['ServiceUnavailable', 'Apple service unavailable'],
  ['InternalServerError', 'Apple service error'],
]);

const providerReasons = [
  'fcm_disabled',
  'fcm_project_missing',
  'fcm_project_invalid',
  'fcm_environment_missing',
  'fcm_environment_invalid',
  'fcm_private_smoke_expired',
  'fcm_unavailable',
  'fcm_internal',
  'fcm_quota_exceeded',
  'fcm_third_party_auth_error',
  'fcm_unspecified_error',
  'web_push_disabled',
  'web_push_not_configured',
  'web_push_failed',
  'apns_disabled',
  'apns_not_configured',
  'wns_disabled',
  'wns_not_configured',
];

// Never echo arbitrary provider responses, endpoint URLs or registration tokens.
export function deliveryReason(code: string | null) {
  if (!code) return null;
  const label = reasons.get(code);
  if (label) return { code, label };
  if (
    providerReasons.includes(code) ||
    /^(fcm|apns|wns)_(400|401|403|404|410|429|500|503)$/.test(code)
  ) {
    const provider = code.startsWith('web_push_') ? 'web_push' : code.split('_')[0];
    const reason = code.slice(provider.length + 1).replaceAll('_', ' ');
    return { code, label: providerLabel(provider) + ' ' + reason };
  }
  return { code: 'operation_failed', label: 'Specific reason unavailable' };
}

export function deliveryGuidance(code: string | undefined) {
  switch (code) {
    case 'fcm_unregistered':
    case 'BadDeviceToken':
    case 'Unregistered':
    case 'endpoint_gone':
    case 'no_active_endpoints':
    case 'wns_404':
    case 'wns_410':
      return 'Ask the user to reopen the app while signed in and check notification permissions so the device can register again.';
    case 'subscription_gone':
    case 'invalid_subscription':
      return 'Ask the user to check site permissions and enable notifications again in the affected browser.';
    case 'subscription_rejected':
      return 'Check the Web Push request and subscription format before asking the user to register again.';
    case 'web_push_auth':
      return 'Check the server’s Web Push credentials and VAPID configuration.';
    case 'DeviceTokenNotForTopic':
      return 'Check the Apple app identifier and push environment used by the server and the app.';
    case 'Forbidden':
    case 'ExpiredProviderToken':
      return 'Check the server’s APNs credentials and provider token lifetime.';
    case 'fcm_invalid_request':
    case 'apns_invalid_request':
      return 'Check the message fields and size against the provider’s requirements.';
    case 'web_push_invalid_request':
    case 'wns_413':
      return 'Reduce the message size to fit the provider’s limit.';
    case 'fcm_sender_id_mismatch':
      return 'Check that the Android build and the server use the same Firebase project.';
    case 'fcm_invalid_argument':
      return 'Check the notification payload and device registration.';
    case 'preferences_disabled':
      return 'The account had push reminders turned off when this reminder ran.';
    case 'delivery_unconfirmed':
      return 'The job finished, but there are no retained attempts to verify provider acceptance.';
    case 'provider_unavailable':
      return 'Check the push provider configuration for this environment.';
    default:
      return null;
  }
}
