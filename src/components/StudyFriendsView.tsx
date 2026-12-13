import { useState, type FormEvent } from 'react';
import { BellRing, Check, Copy, ExternalLink, MessageCircle, Trash2, UserPlus } from 'lucide-react';
import type { StudyFriend, StudyStats, UserProfile } from '../types/study';
import {
  buildWhatsAppInviteUrl,
  buildWhatsAppNudgeUrl,
  isValidPhoneNumber,
} from '../utils/studyLogic';

interface StudyFriendsViewProps {
  profile: UserProfile;
  friends: StudyFriend[];
  stats: StudyStats;
  onSaveProfile: (profile: UserProfile) => void;
  onAddFriend: (name: string, phoneNumber: string) => void;
  onRemoveFriend: (friendId: string) => void;
}

export function StudyFriendsView({
  profile,
  friends,
  stats,
  onSaveProfile,
  onAddFriend,
  onRemoveFriend,
}: StudyFriendsViewProps) {
  const [displayName, setDisplayName] = useState(profile.displayName);
  const [myPhone, setMyPhone] = useState(profile.phoneNumber);
  const [profileSaved, setProfileSaved] = useState(false);

  const [friendName, setFriendName] = useState('');
  const [friendPhone, setFriendPhone] = useState('');
  const [formError, setFormError] = useState<string | null>(null);
  const [copiedId, setCopiedId] = useState<string | null>(null);

  const appUrl =
    typeof window !== 'undefined' ? window.location.origin : 'https://studyloop.app';

  function handleSaveProfile(e: FormEvent) {
    e.preventDefault();
    if (myPhone.trim() && !isValidPhoneNumber(myPhone)) {
      setFormError('Please enter a valid phone number with country/area code (7–15 digits).');
      return;
    }
    setFormError(null);
    onSaveProfile({
      displayName: displayName.trim(),
      phoneNumber: myPhone.trim(),
    });
    setProfileSaved(true);
    window.setTimeout(() => setProfileSaved(false), 2000);
  }

  function handleAddFriend(e: FormEvent) {
    e.preventDefault();
    if (!friendName.trim()) {
      setFormError("Please enter your friend's name.");
      return;
    }
    if (!isValidPhoneNumber(friendPhone)) {
      setFormError('Enter a valid phone number (7–15 digits, e.g., +1 555 234 5678).');
      return;
    }
    setFormError(null);
    onAddFriend(friendName.trim(), friendPhone.trim());
    setFriendName('');
    setFriendPhone('');
  }

  async function handleCopyInvite(friendId: string, url: string) {
    try {
      await navigator.clipboard.writeText(url);
      setCopiedId(friendId);
      window.setTimeout(() => setCopiedId(null), 2000);
    } catch {
      // Clipboard API may be restricted
    }
  }

  const genericInviteUrl = buildWhatsAppInviteUrl(
    '',
    profile,
    stats.streakDays,
    stats.bestQuizScorePct,
    appUrl,
  );

  return (
    <section
      aria-label="Contacts and Study Friends"
      className="flex h-full flex-col overflow-y-auto bg-[#eef2f6] dark:bg-[#0f172a]"
    >
      {/* Flat Top Summary & Share Challenge */}
      <div className="flex flex-wrap items-center justify-between gap-3 border-b border-[#e2e8f0] bg-white px-4 py-3 dark:border-slate-800 dark:bg-[#1e293b]">
        <div>
          <h2 className="text-base font-bold text-[#1e293b] dark:text-slate-100">
            Study Contacts
          </h2>
          <p className="mt-0.5 text-xs text-slate-600 dark:text-slate-400">
            <span className="font-mono-tabular font-semibold">{stats.streakDays}d</span> streak
            {stats.bestQuizScorePct > 0 ? (
              <>
                <span aria-hidden="true"> · </span>
                <span className="font-mono-tabular font-semibold">{stats.bestQuizScorePct}%</span> quiz best
              </>
            ) : null}
          </p>
        </div>

        <a
          href={genericInviteUrl}
          target="_blank"
          rel="noopener noreferrer"
          className="inline-flex min-h-[38px] items-center gap-1.5 whitespace-nowrap rounded-[8px] bg-[#2563eb] px-3.5 py-1.5 text-xs font-semibold text-white hover:bg-[#1d4ed8]"
        >
          <MessageCircle className="h-3.5 w-3.5" aria-hidden="true" />
          <span>Invite via WhatsApp</span>
          <ExternalLink className="h-3 w-3" aria-hidden="true" />
        </a>
      </div>

      {formError ? (
        <div
          role="alert"
          className="border-b border-rose-300 bg-rose-50 px-4 py-2 text-xs text-rose-800 dark:border-rose-500/30 dark:bg-rose-950/60 dark:text-rose-200"
        >
          {formError}
        </div>
      ) : null}

      <div className="grid divide-y divide-[#e2e8f0] border-b border-[#e2e8f0] bg-white dark:divide-slate-800 dark:border-slate-800 dark:bg-[#1e293b] lg:grid-cols-2 lg:divide-x lg:divide-y-0">
        {/* Your Profile */}
        <form onSubmit={handleSaveProfile} className="space-y-3 p-4">
          <h3 className="text-xs font-bold uppercase tracking-wide text-[#1e3a8a] dark:text-blue-400">
            Your Study Profile
          </h3>
          <div className="grid gap-2.5 sm:grid-cols-2">
            <div>
              <label htmlFor="profile-name" className="mb-1 block text-xs text-slate-600 dark:text-slate-400">
                Display Name
              </label>
              <input
                id="profile-name"
                type="text"
                value={displayName}
                onChange={(e) => setDisplayName(e.target.value)}
                placeholder="e.g. Alex Rivera"
                className="min-h-[40px] w-full rounded-[8px] border border-[#e2e8f0] bg-[#eef2f6] px-3 py-1.5 text-sm text-[#1e293b] focus:border-[#2563eb] focus:outline-none dark:border-slate-700 dark:bg-[#0f172a] dark:text-slate-100"
              />
            </div>
            <div>
              <label htmlFor="profile-phone" className="mb-1 block text-xs text-slate-600 dark:text-slate-400">
                Your Phone Number
              </label>
              <input
                id="profile-phone"
                type="tel"
                value={myPhone}
                onChange={(e) => setMyPhone(e.target.value)}
                placeholder="+1 555 019 2834"
                className="font-mono-tabular min-h-[40px] w-full rounded-[8px] border border-[#e2e8f0] bg-[#eef2f6] px-3 py-1.5 text-sm text-[#1e293b] focus:border-[#2563eb] focus:outline-none dark:border-slate-700 dark:bg-[#0f172a] dark:text-slate-100"
              />
            </div>
          </div>
          <div className="flex items-center justify-between gap-2">
            <span className="text-xs text-slate-500 dark:text-slate-400">
              {profileSaved ? 'Saved locally!' : 'Stored only in your browser'}
            </span>
            <button
              type="submit"
              className="min-h-[38px] rounded-[8px] bg-[#2563eb] px-3.5 py-1.5 text-xs font-semibold text-white hover:bg-[#1d4ed8]"
            >
              Save Profile
            </button>
          </div>
        </form>

        {/* Add Friend */}
        <form onSubmit={handleAddFriend} className="space-y-3 p-4">
          <h3 className="text-xs font-bold uppercase tracking-wide text-[#1e3a8a] dark:text-blue-400">
            Add Study Friend
          </h3>
          <div className="grid gap-2.5 sm:grid-cols-2">
            <div>
              <label htmlFor="friend-name" className="mb-1 block text-xs text-slate-600 dark:text-slate-400">
                Friend Name
              </label>
              <input
                id="friend-name"
                type="text"
                value={friendName}
                onChange={(e) => setFriendName(e.target.value)}
                placeholder="e.g. Jordan Lee"
                className="min-h-[40px] w-full rounded-[8px] border border-[#e2e8f0] bg-[#eef2f6] px-3 py-1.5 text-sm text-[#1e293b] focus:border-[#2563eb] focus:outline-none dark:border-slate-700 dark:bg-[#0f172a] dark:text-slate-100"
              />
            </div>
            <div>
              <label htmlFor="friend-phone" className="mb-1 block text-xs text-slate-600 dark:text-slate-400">
                Friend Phone Number
              </label>
              <input
                id="friend-phone"
                type="tel"
                value={friendPhone}
                onChange={(e) => setFriendPhone(e.target.value)}
                placeholder="+1 555 987 6543"
                className="font-mono-tabular min-h-[40px] w-full rounded-[8px] border border-[#e2e8f0] bg-[#eef2f6] px-3 py-1.5 text-sm text-[#1e293b] focus:border-[#2563eb] focus:outline-none dark:border-slate-700 dark:bg-[#0f172a] dark:text-slate-100"
              />
            </div>
          </div>
          <div className="flex justify-end">
            <button
              type="submit"
              className="inline-flex min-h-[38px] items-center gap-1.5 rounded-[8px] bg-[#2563eb] px-3.5 py-1.5 text-xs font-semibold text-white hover:bg-[#1d4ed8]"
            >
              <UserPlus className="h-3.5 w-3.5" aria-hidden="true" />
              <span>Add Friend</span>
            </button>
          </div>
        </form>
      </div>

      {/* Edge-to-Edge Contacts Hairline List */}
      <div className="bg-white dark:bg-[#0f172a]">
        <div className="border-b border-[#e2e8f0] px-4 py-2 text-xs font-semibold text-slate-500 dark:border-slate-800 dark:text-slate-400">
          Saved Study Contacts ({friends.length})
        </div>

        {friends.length === 0 ? (
          <div className="px-4 py-8 text-center">
            <p className="text-sm font-medium text-[#1e293b] dark:text-slate-100">
              No study friends added yet.
            </p>
            <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">
              Add a classmate&rsquo;s phone number above to generate a one-tap WhatsApp study challenge.
            </p>
          </div>
        ) : (
          <ul className="divide-y divide-[#e2e8f0] dark:divide-slate-800">
            {friends.map((friend) => {
              const inviteUrl = buildWhatsAppInviteUrl(
                friend.phoneNumber,
                profile,
                stats.streakDays,
                stats.bestQuizScorePct,
                appUrl,
              );
              const nudgeUrl = buildWhatsAppNudgeUrl(
                friend.name,
                friend.phoneNumber,
                profile,
                stats.streakDays,
                appUrl,
              );
              const initials = friend.name
                .split(/\s+/)
                .filter(Boolean)
                .slice(0, 2)
                .map((w) => w[0]?.toUpperCase() ?? '')
                .join('') || 'SF';

              return (
                <li
                  key={friend.id}
                  className="flex min-h-[68px] flex-wrap items-center justify-between gap-3 px-4 py-2.5"
                >
                  <div className="flex min-w-0 items-center gap-3">
                    <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-full bg-[#1e3a8a] text-xs font-bold text-white">
                      {initials}
                    </span>
                    <div className="min-w-0">
                      <p className="truncate text-sm font-semibold text-[#1e293b] dark:text-slate-100">
                        {friend.name}
                      </p>
                      <p className="font-mono-tabular text-xs text-slate-500 dark:text-slate-400">
                        {friend.phoneNumber}
                      </p>
                    </div>
                  </div>

                  <div className="flex flex-wrap items-center gap-1.5">
                    <a
                      href={nudgeUrl}
                      target="_blank"
                      rel="noopener noreferrer"
                      aria-label={`Nudge ${friend.name} via WhatsApp`}
                      title="Send a friendly streak reminder on WhatsApp"
                      className="inline-flex min-h-[36px] items-center gap-1 whitespace-nowrap rounded-[8px] border border-[#2563eb] bg-[#dbeafe] px-2.5 py-1 text-xs font-semibold text-[#1e3a8a] hover:bg-blue-200 dark:border-blue-400 dark:bg-[#1d4ed8]/30 dark:text-blue-200"
                    >
                      <BellRing className="h-3.5 w-3.5" aria-hidden="true" />
                      <span>Nudge</span>
                    </a>

                    <button
                      type="button"
                      onClick={() => handleCopyInvite(friend.id, inviteUrl)}
                      aria-label={`Copy invite link for ${friend.name}`}
                      className="inline-flex min-h-[36px] items-center gap-1 rounded-[8px] border border-[#e2e8f0] bg-white px-2.5 py-1 text-xs font-medium text-[#1e293b] hover:bg-[#eef2f6] dark:border-slate-700 dark:bg-[#1e293b] dark:text-slate-200"
                    >
                      {copiedId === friend.id ? (
                        <>
                          <Check className="h-3.5 w-3.5 text-[#2563eb]" aria-hidden="true" />
                          <span>Copied</span>
                        </>
                      ) : (
                        <>
                          <Copy className="h-3.5 w-3.5" aria-hidden="true" />
                          <span>Copy</span>
                        </>
                      )}
                    </button>

                    <a
                      href={inviteUrl}
                      target="_blank"
                      rel="noopener noreferrer"
                      aria-label={`Invite ${friend.name} via WhatsApp`}
                      className="inline-flex min-h-[36px] items-center gap-1 whitespace-nowrap rounded-[8px] bg-[#2563eb] px-3 py-1 text-xs font-semibold text-white hover:bg-[#1d4ed8]"
                    >
                      <MessageCircle className="h-3.5 w-3.5" aria-hidden="true" />
                      <span>Invite</span>
                    </a>

                    <button
                      type="button"
                      onClick={() => onRemoveFriend(friend.id)}
                      aria-label={`Remove ${friend.name}`}
                      className="flex h-9 w-9 items-center justify-center rounded-[8px] border border-[#e2e8f0] text-slate-500 hover:border-rose-400 hover:text-rose-600 dark:border-slate-700 dark:text-slate-400 dark:hover:text-rose-400"
                    >
                      <Trash2 className="h-4 w-4" aria-hidden="true" />
                    </button>
                  </div>
                </li>
              );
            })}
          </ul>
        )}
      </div>
    </section>
  );
}
