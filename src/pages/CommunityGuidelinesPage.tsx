import React from 'react';
import { LegalPageLayout } from '../components/LegalPageLayout';
import { NavigateFn } from '../types/navigation';

interface CommunityGuidelinesPageProps {
  onNavigate: NavigateFn;
}

export const CommunityGuidelinesPage: React.FC<CommunityGuidelinesPageProps> = ({
  onNavigate,
}) => {
  return (
    <LegalPageLayout
      currentRoute="/community-guidelines"
      breadcrumbLabel="Community Standards"
      eyebrow="Community Standards & Policy"
      title="Community Guidelines"
      subtitle="The social framework, shared expectations, and safety architecture that keep music human, respectful, and authentic across all shared spaces."
      documentId="MSC-CG-V1.0"
      onNavigate={onNavigate}
    >
      {/* 01 */}
      <section className="scroll-mt-24 space-y-4" id="section-1">
        <div className="flex items-baseline gap-3">
          <span className="text-xs font-mono font-bold text-[#ffafd6]">01.</span>
          <h2 className="text-xl sm:text-2xl font-bold text-white">
            Introduction and Purpose
          </h2>
        </div>
        <p>
          Musica is founded on the belief that music is an intimate, expressive human medium that creates genuine connection. These Community Guidelines set clear expectations for behavior on our mobile applications, web services, and shared listening environments. Our objective is to safeguard every listener, curator, and creator while nurturing open dialogue, mutual respect, and cultural celebration.
        </p>
                  <p>
                    By accessing or using Musica, you agree to uphold these standards alongside our Terms of Use and Privacy Policy. When participating in group chats, broadcasting real-time activity on the Sound Map, or curating public listening spaces, you represent the shared culture of this ecosystem.
                  </p>
                </section>

                {/* 02 */}
                <section className="scroll-mt-28 space-y-4" id="section-2">
                  <div className="flex items-baseline gap-3">
                    <span className="text-xs font-mono font-bold text-primary">02.</span>
                    <h2 className="text-xl sm:text-2xl font-headline font-bold text-on-surface">
                      Scope and Application
                    </h2>
                  </div>
                  <p>
                    These Guidelines govern all user interactions and content transmitted through Musica. This framework applies without limitation across:
                  </p>
                  <ul className="space-y-2.5 pl-2 sm:pl-4">
                    <li className="flex items-start gap-3">
                      <span className="text-primary font-mono text-xs mt-1">·</span>
                      <span>
                        <strong className="text-on-surface">User Profiles:</strong> Handles, display names, profile avatars, headers, personal bios, and linked external identities.
                      </span>
                    </li>
                    <li className="flex items-start gap-3">
                      <span className="text-primary font-mono text-xs mt-1">·</span>
                      <span>
                        <strong className="text-on-surface">Shared Communications:</strong> Direct messages, private listener channels, public community group feeds, and pinned comments.
                      </span>
                    </li>
                    <li className="flex items-start gap-3">
                      <span className="text-primary font-mono text-xs mt-1">·</span>
                      <span>
                        <strong className="text-on-surface">Dynamic Coordinates &amp; Maps:</strong> Sound Map geo-drops, pin annotations, venue beacons, and localized listening clusters.
                      </span>
                    </li>
                    <li className="flex items-start gap-3">
                      <span className="text-primary font-mono text-xs mt-1">·</span>
                      <span>
                        <strong className="text-on-surface">Curated Artifacts:</strong> Collaborative playlists, track reaction tags, audio snippets, editorial review cards, and listening logs.
                      </span>
                    </li>
                  </ul>
                </section>

                {/* 03 */}
                <section className="scroll-mt-28 space-y-4" id="section-3">
                  <div className="flex items-baseline gap-3">
                    <span className="text-xs font-mono font-bold text-primary">03.</span>
                    <h2 className="text-xl sm:text-2xl font-headline font-bold text-on-surface">
                      Respectful Conduct and Freedom of Expression
                    </h2>
                  </div>
                  <p>
                    Musica celebrates passionate debate, critique, and distinct cultural taste. Healthy disagreement about music, aesthetics, releases, and artistic intent is strongly welcomed. However, we draw a clear distinction between vigorous creative debate and interpersonal abuse. Freedom of expression does not grant permission to demean, threaten, systematically harass, or intimidate fellow community members.
                  </p>
                  <p>
                    We expect every member to approach conversations in good faith, respecting the subjective nature of artistic expression and listening journeys.
                  </p>
                </section>

                {/* 04 */}
                <section className="scroll-mt-28 space-y-4" id="section-4">
                  <div className="flex items-baseline gap-3">
                    <span className="text-xs font-mono font-bold text-primary">04.</span>
                    <h2 className="text-xl sm:text-2xl font-headline font-bold text-on-surface">
                      Bullying, Harassment and Intimidation
                    </h2>
                  </div>
                  <p>
                    We enforce an unequivocal zero-tolerance stance against targeted harassment and intimidation. You may not engage in or organize actions intended to degrade, threaten, or shame another person. Prohibited behaviors include:
                  </p>
                  <div className="p-5 rounded-xl bg-surface-container-low space-y-3 border border-white/[0.04]">
                    <ul className="space-y-2.5 text-sm sm:text-base">
                      <li className="flex items-start gap-3">
                        <span className="material-symbols-outlined text-primary text-[18px] mt-0.5 flex-shrink-0">
                          block
                        </span>
                        <span>Direct or implied threats of physical, financial, or emotional harm.</span>
                      </li>
                      <li className="flex items-start gap-3">
                        <span className="material-symbols-outlined text-primary text-[18px] mt-0.5 flex-shrink-0">
                          block
                        </span>
                        <span>Coordinated pile-ons, brigade campaigns, or mass tagging designed to overwhelm or silence individuals.</span>
                      </li>
                      <li className="flex items-start gap-3">
                        <span className="material-symbols-outlined text-primary text-[18px] mt-0.5 flex-shrink-0">
                          block
                        </span>
                        <span>Persistent, uninvited contact across private or public channels after being requested to cease.</span>
                      </li>
                      <li className="flex items-start gap-3">
                        <span className="material-symbols-outlined text-primary text-[18px] mt-0.5 flex-shrink-0">
                          block
                        </span>
                        <span>Creating dedicated groups or playlists with the explicit purpose of ridiculing or defaming another listener.</span>
                      </li>
                    </ul>
                  </div>
                </section>

                {/* 05 */}
                <section className="scroll-mt-28 space-y-4" id="section-5">
                  <div className="flex items-baseline gap-3">
                    <span className="text-xs font-mono font-bold text-primary">05.</span>
                    <h2 className="text-xl sm:text-2xl font-headline font-bold text-on-surface">
                      Hate Speech and Discrimination
                    </h2>
                  </div>
                  <p>
                    Musica is an inclusive ecosystem. We strictly prohibit content or conduct that attacks, denigrates, incites violence against, or dehumanizes any person or group based on protected characteristics including race, ethnicity, nationality, religion, sexual orientation, gender identity, sex, disability, age, or medical condition.
                  </p>
                  <p>
                    Use of hateful slurs, supremacist iconography, dehumanizing rhetoric, or coded hate dog-whistles results in immediate suspension and potential permanent termination of the associated accounts.
                  </p>
                </section>

                {/* 06 */}
                <section className="scroll-mt-28 space-y-4" id="section-6">
                  <div className="flex items-baseline gap-3">
                    <span className="text-xs font-mono font-bold text-primary">06.</span>
                    <h2 className="text-xl sm:text-2xl font-headline font-bold text-on-surface">
                      Child Safety and Protection
                    </h2>
                  </div>
                  <p>
                    The protection of minors is paramount. Musica has a definitive zero-tolerance policy regarding child sexual abuse material (CSAM), child sexual exploitation and abuse (CSAE), grooming behavior, or any form of predatory conduct.
                  </p>
                  <ul className="space-y-2.5 pl-2 sm:pl-4">
                    <li className="flex items-start gap-3">
                      <span className="text-primary font-mono text-xs mt-1">·</span>
                      <span>Any facilitation, sharing, solicitation, or storage of child exploitation material triggers instant account destruction.</span>
                    </li>
                    <li className="flex items-start gap-3">
                      <span className="text-primary font-mono text-xs mt-1">·</span>
                      <span>All relevant digital identifiers and incident reports are referred immediately to the National Center for Missing &amp; Exploited Children (NCMEC), An Garda Síochána (Irish National Police), and relevant European law enforcement authorities.</span>
                    </li>
                    <li className="flex items-start gap-3">
                      <span className="text-primary font-mono text-xs mt-1">·</span>
                      <span>Adult users may not solicit private contacts or meetups with minor members under any circumstances.</span>
                    </li>
                  </ul>
                </section>

                {/* 07 */}
                <section className="scroll-mt-28 space-y-4" id="section-7">
                  <div className="flex items-baseline gap-3">
                    <span className="text-xs font-mono font-bold text-primary">07.</span>
                    <h2 className="text-xl sm:text-2xl font-headline font-bold text-on-surface">
                      Sexual Content and Exploitation
                    </h2>
                  </div>
                  <p>
                    Musica is designed for music exploration and community connection, not adult entertainment. Users may not share, post, or link to sexually explicit content, pornography, non-consensual sexual imagery (including revenge imagery), or services facilitating commercial sexual exchanges.
                  </p>
                  <p>
                    Artistic album art that depicts non-gratuitous nudity in an established cultural or historical context may be permitted at our moderation team’s discretion, subject to regional regulatory compliance.
                  </p>
                </section>

                {/* 08 */}
                <section className="scroll-mt-28 space-y-4" id="section-8">
                  <div className="flex items-baseline gap-3">
                    <span className="text-xs font-mono font-bold text-primary">08.</span>
                    <h2 className="text-xl sm:text-2xl font-headline font-bold text-on-surface">
                      Violence, Threats and Dangerous Conduct
                    </h2>
                  </div>
                  <p>
                    Content depicting graphic violence, glorifying terrorist or violent extremist entities, celebrating mass casualties, or threatening bodily harm against any individual or community is strictly prohibited. You may not coordinate illegal operations, promote violent extremism, or encourage real-world physical danger.
                  </p>
                </section>

                {/* 09 */}
                <section className="scroll-mt-28 space-y-4" id="section-9">
                  <div className="flex items-baseline gap-3">
                    <span className="text-xs font-mono font-bold text-primary">09.</span>
                    <h2 className="text-xl sm:text-2xl font-headline font-bold text-on-surface">
                      Self-Harm and Suicide-Related Content
                    </h2>
                  </div>
                  <p>
                    We prioritize the well-being of our community above all else. Users may not post content that encourages, glorifies, instructs, or provides methods for self-harm or suicide.
                  </p>
                  <div className="p-4 rounded-xl bg-surface-container flex items-start gap-3 border border-white/[0.05]">
                    <span className="material-symbols-outlined text-primary text-[20px] mt-0.5 shrink-0">
                      favorite
                    </span>
                    <p className="text-xs sm:text-sm text-on-surface leading-relaxed">
                      If our systems detect indicators that someone may be in distress, we may display supportive crisis resources or intervention hotlines. If you or someone you know is struggling, we urge you to contact your local emergency health service or national helpline immediately.
                    </p>
                  </div>
                </section>

                {/* 10 */}
                <section className="scroll-mt-28 space-y-4" id="section-10">
                  <div className="flex items-baseline gap-3">
                    <span className="text-xs font-mono font-bold text-primary">10.</span>
                    <h2 className="text-xl sm:text-2xl font-headline font-bold text-on-surface">
                      Privacy and Personal Information
                    </h2>
                  </div>
                  <p>
                    Every listener’s privacy must be honored. Doxxing—publishing another person&apos;s private personal information without explicit consent—is a critical violation resulting in immediate suspension. Do not distribute:
                  </p>
                  <ul className="space-y-2.5 pl-2 sm:pl-4">
                    <li className="flex items-start gap-3">
                      <span className="text-primary font-mono text-xs mt-1">·</span>
                      <span>Residential street addresses, personal email addresses, phone numbers, or government identification records.</span>
                    </li>
                    <li className="flex items-start gap-3">
                      <span className="text-primary font-mono text-xs mt-1">·</span>
                      <span>Private financial accounts, banking passwords, or personal health details.</span>
                    </li>
                    <li className="flex items-start gap-3">
                      <span className="text-primary font-mono text-xs mt-1">·</span>
                      <span>Real-time location data intended to surveil, trail, or reveal an individual against their explicit wishes.</span>
                    </li>
                  </ul>
                </section>

                {/* 11 */}
                <section className="scroll-mt-28 space-y-4" id="section-11">
                  <div className="flex items-baseline gap-3">
                    <span className="text-xs font-mono font-bold text-primary">11.</span>
                    <h2 className="text-xl sm:text-2xl font-headline font-bold text-on-surface">
                      Music Sharing and Copyright
                    </h2>
                  </div>
                  <p>
                    Musica functions as a discovery and social curation ecosystem that interfaces with legitimate streaming services and verified metadata libraries. Respect copyright owners, labels, recording artists, and songwriters.
                  </p>
                  <p>
                    You may not upload, share, or broadcast pirated audio files, leaked unreleased master recordings, cracked software keys, or links to illegitimate repositories. If you believe your intellectual property rights have been infringed on Musica, please issue a formal notice to our designated copyright agent at{' '}
                    <a
                      href="mailto:support.musica@gmail.com"
                      className="text-primary underline font-medium hover:text-white transition-colors"
                    >
                      support.musica@gmail.com
                    </a>
                    .
                  </p>
                </section>

                {/* 12 */}
                <section className="scroll-mt-28 space-y-4" id="section-12">
                  <div className="flex items-baseline gap-3">
                    <span className="text-xs font-mono font-bold text-primary">12.</span>
                    <h2 className="text-xl sm:text-2xl font-headline font-bold text-on-surface">
                      Spam, Fraud and Deceptive Conduct
                    </h2>
                  </div>
                  <p>
                    Authentic community requires genuine human participants. You may not use Musica to deceive or exploit others. Prohibited activities include:
                  </p>
                  <div className="p-5 rounded-xl bg-surface-container-low space-y-2.5 border border-white/[0.04]">
                    <ul className="space-y-2 text-sm sm:text-base">
                      <li className="flex items-start gap-3">
                        <span className="text-secondary font-mono text-xs mt-1">·</span>
                        <span>Impersonating artists, public figures, Musica team personnel, or other platform members.</span>
                      </li>
                      <li className="flex items-start gap-3">
                        <span className="text-secondary font-mono text-xs mt-1">·</span>
                        <span>Operating automated bot networks to artificially inflate follower counts, stream metrics, or Sound Map pins.</span>
                      </li>
                      <li className="flex items-start gap-3">
                        <span className="text-secondary font-mono text-xs mt-1">·</span>
                        <span>Phishing schemes, credential harvesting, or unsolicited commercial messages promoting financial scams and crypto schemes.</span>
                      </li>
                    </ul>
                  </div>
                </section>

                {/* 13 */}
                <section className="scroll-mt-28 space-y-4" id="section-13">
                  <div className="flex items-baseline gap-3">
                    <span className="text-xs font-mono font-bold text-primary">13.</span>
                    <h2 className="text-xl sm:text-2xl font-headline font-bold text-on-surface">
                      Group Chats and Community Administration
                    </h2>
                  </div>
                  <p>
                    Community Group owners, channel creators, and administrators bear responsibility for establishing constructive tones within their spaces. While group admins may set supplementary localized rules, they may never sanction violations of these overarching platform Guidelines.
                  </p>
                  <p>
                    Channel administrators who intentionally harbor, encourage, or overlook pervasive hate speech, doxxing, or illegal exchanges will have their communities disbanded and admin credentials revoked.
                  </p>
                </section>

                {/* 14 */}
                <section className="scroll-mt-28 space-y-4" id="section-14">
                  <div className="flex items-baseline gap-3">
                    <span className="text-xs font-mono font-bold text-primary">14.</span>
                    <h2 className="text-xl sm:text-2xl font-headline font-bold text-on-surface">
                      Sound Map and Shared Listening
                    </h2>
                  </div>
                  <p>
                    The Sound Map connects listeners geographically through ambient sonic footprints. You are responsible for the track beacons you drop in physical locations. Do not pin abusive notes, vulgar descriptions, or unauthorized personal details to geographical venues.
                  </p>
                  <p>
                    When utilizing shared live rooms or the Live Atmosphere sync mode, users must respect the audio environment and adhere to common listening courtesy without malicious audio disruption.
                  </p>
                </section>

                {/* 15 */}
                <section className="scroll-mt-28 space-y-4" id="section-15">
                  <div className="flex items-baseline gap-3">
                    <span className="text-xs font-mono font-bold text-primary">15.</span>
                    <h2 className="text-xl sm:text-2xl font-headline font-bold text-on-surface">
                      Reporting Content and Conduct
                    </h2>
                  </div>
                  <p>
                    Community members play an active role in maintaining Musica’s high safety standards. If you observe content or conduct that breaches these guidelines, please report it directly through the in-app context menu (accessible via three-dot actions on all profiles, messages, and track cards).
                  </p>
                  <p>
                    For urgent incidents, persistent harassment, or sensitive escalations requiring human review, you can contact our Trust &amp; Safety team at{' '}
                    <a
                      href="mailto:support.musica@gmail.com"
                      className="text-primary underline font-medium hover:text-white transition-colors"
                    >
                      support.musica@gmail.com
                    </a>
                    .
                  </p>
                </section>

                {/* 16 */}
                <section className="scroll-mt-28 space-y-4" id="section-16">
                  <div className="flex items-baseline gap-3">
                    <span className="text-xs font-mono font-bold text-primary">16.</span>
                    <h2 className="text-xl sm:text-2xl font-headline font-bold text-on-surface">
                      Automated Moderation and Musica Intelligence
                    </h2>
                  </div>
                  <p>
                    Musica utilizes a hybrid moderation framework consisting of advanced algorithmic filters (powered by Musica Intelligence) paired with human review teams. Automated models analyze high-volume public endpoints, text inputs, and visual media to proactively intercept CSAM, known phishing urls, malicious bots, and severe hate speech before distribution.
                  </p>
                  <p>
                    Algorithmic determinations that limit user privileges are audited on an ongoing basis to mitigate bias and prevent false detections.
                  </p>
                </section>

                {/* 17 */}
                <section className="scroll-mt-28 space-y-4" id="section-17">
                  <div className="flex items-baseline gap-3">
                    <span className="text-xs font-mono font-bold text-primary">17.</span>
                    <h2 className="text-xl sm:text-2xl font-headline font-bold text-on-surface">
                      Enforcement Measures
                    </h2>
                  </div>
                  <p>
                    When a violation is detected or verified, Musica enforces proportional corrective measures based on severity, intentionality, and past conduct history:
                  </p>
                  <div className="space-y-3">
                    <div className="p-4 rounded-xl bg-surface-container flex items-start gap-4 border border-white/[0.04]">
                      <span className="text-xs font-mono text-primary font-bold tabular-nums">
                        01.
                      </span>
                      <div>
                        <h4 className="text-sm font-semibold text-on-surface">
                          Formal Notice &amp; Warning
                        </h4>
                        <p className="text-xs sm:text-sm text-on-surface-variant mt-0.5">
                          An educational alert alerting the member of policy boundaries without restricting access.
                        </p>
                      </div>
                    </div>
                    <div className="p-4 rounded-xl bg-surface-container flex items-start gap-4 border border-white/[0.04]">
                      <span className="text-xs font-mono text-primary font-bold tabular-nums">
                        02.
                      </span>
                      <div>
                        <h4 className="text-sm font-semibold text-on-surface">Content Removal</h4>
                        <p className="text-xs sm:text-sm text-on-surface-variant mt-0.5">
                          Immediate deletion of non-compliant bios, pins, comments, or playlists.
                        </p>
                      </div>
                    </div>
                    <div className="p-4 rounded-xl bg-surface-container flex items-start gap-4 border border-white/[0.04]">
                      <span className="text-xs font-mono text-primary font-bold tabular-nums">
                        03.
                      </span>
                      <div>
                        <h4 className="text-sm font-semibold text-on-surface">
                          Feature-Specific Cooldowns
                        </h4>
                        <p className="text-xs sm:text-sm text-on-surface-variant mt-0.5">
                          Temporary revocation of group chat, comment, or Sound Map sharing privileges (24 hours to 30 days).
                        </p>
                      </div>
                    </div>
                    <div className="p-4 rounded-xl bg-surface-container flex items-start gap-4 border border-white/[0.04]">
                      <span className="text-xs font-mono text-primary font-bold tabular-nums">
                        04.
                      </span>
                      <div>
                        <h4 className="text-sm font-semibold text-on-surface">
                          Permanent Platform Exclusion
                        </h4>
                        <p className="text-xs sm:text-sm text-on-surface-variant mt-0.5">
                          Definitive account termination and device/credential bans for egregious or repetitive harm.
                        </p>
                      </div>
                    </div>
                  </div>
                </section>

                {/* 18 */}
                <section className="scroll-mt-28 space-y-4" id="section-18">
                  <div className="flex items-baseline gap-3">
                    <span className="text-xs font-mono font-bold text-primary">18.</span>
                    <h2 className="text-xl sm:text-2xl font-headline font-bold text-on-surface">
                      Suspension and Account Restrictions
                    </h2>
                  </div>
                  <p>
                    Accounts subject to temporary or permanent suspension forfeit their access to active social rooms, group threads, and Sound Map broadcasting. Bypassing account suspensions by generating alternative accounts or spoofing identities is a severe breach that will result in the immediate permanent blacklist of all related devices and IP coordinates.
                  </p>
                </section>

                {/* 19 */}
                <section className="scroll-mt-28 space-y-4" id="section-19">
                  <div className="flex items-baseline gap-3">
                    <span className="text-xs font-mono font-bold text-primary">19.</span>
                    <h2 className="text-xl sm:text-2xl font-headline font-bold text-on-surface">
                      Appeals and Review
                    </h2>
                  </div>
                  <p>
                    We recognize that nuance matters in musical discourse and human interaction. If you believe your content or account was flagged or penalized in error, you hold the right to file an official appeal within fourteen (14) calendar days of notification.
                  </p>
                  <p>
                    Appeals are evaluated by human safety specialists who conduct independent re-evaluations. If our initial finding is determined to have been mistaken, full account status and previously removed content will be restored promptly.
                  </p>
                </section>

                {/* 20 */}
                <section className="scroll-mt-28 space-y-4" id="section-20">
                  <div className="flex items-baseline gap-3">
                    <span className="text-xs font-mono font-bold text-primary">20.</span>
                    <h2 className="text-xl sm:text-2xl font-headline font-bold text-on-surface">
                      Transparency and Fair Treatment
                    </h2>
                  </div>
                  <p>
                    Musica administers guidelines consistently, fairly, and without favor. Enforcement actions are not influenced by an account holder&apos;s listener volume, celebrity status, subscription tier, or platform tenure. We prepare regular internal trust summaries to ensure uniform application of these principles across all geographies.
                  </p>
                </section>

                {/* 21 */}
                <section className="scroll-mt-28 space-y-4" id="section-21">
                  <div className="flex items-baseline gap-3">
                    <span className="text-xs font-mono font-bold text-primary">21.</span>
                    <h2 className="text-xl sm:text-2xl font-headline font-bold text-on-surface">
                      Misuse of Reporting and Appeals
                    </h2>
                  </div>
                  <p>
                    Our safety infrastructure depends on genuine, good-faith reporting. Repeatedly filing falsified claims, weaponizing reporting systems to target artists or individuals based on taste disagreements, or flooding appeal mechanisms with fraudulent documentation is strictly prohibited and subject to account restriction.
                  </p>
                </section>

                {/* 22 */}
                <section className="scroll-mt-28 space-y-4" id="section-22">
                  <div className="flex items-baseline gap-3">
                    <span className="text-xs font-mono font-bold text-primary">22.</span>
                    <h2 className="text-xl sm:text-2xl font-headline font-bold text-on-surface">
                      Responsibilities of Moderators and Administrators
                    </h2>
                  </div>
                  <p>
                    Volunteer community leaders, room hosts, and group admins are custodians of our communal spaces. Moderators are required to act with fairness, refrain from arbitrary power abuse, and protect group participants from external harassment. Musica reserves the right to remove administrator status from any user who uses host privileges to exploit or mistreat others.
                  </p>
                </section>

                {/* 23 */}
                <section className="scroll-mt-28 space-y-4" id="section-23">
                  <div className="flex items-baseline gap-3">
                    <span className="text-xs font-mono font-bold text-primary">23.</span>
                    <h2 className="text-xl sm:text-2xl font-headline font-bold text-on-surface">
                      Changes to These Guidelines
                    </h2>
                  </div>
                  <p>
                    As Musica introduces new real-time listening features, collective rooms, and sensory models, these Community Guidelines may be adjusted to accommodate emerging dynamics. Substantial revisions will be announced directly within the mobile application or via email thirty (30) days prior to taking effect. Continued engagement with our service following revisions constitutes acceptance.
                  </p>
                </section>

                {/* 24 */}
                <section className="scroll-mt-28 space-y-6 pt-4" id="section-24">
                  <div className="flex items-baseline gap-3">
                    <span className="text-xs font-mono font-bold text-primary">24.</span>
                    <h2 className="text-xl sm:text-2xl font-headline font-bold text-on-surface">
                      Contact and Complaints
                    </h2>
                  </div>
                  <p>
                    If you have questions regarding these guidelines, require assistance with a community incident, or wish to present feedback, our Trust &amp; Safety operations team is directly reachable.
                  </p>

                  {/* Styled High-Contrast Card */}
                  <div className="p-6 sm:p-8 rounded-2xl bg-white/[0.03] border border-white/10 shadow-xl relative overflow-hidden">
                    <div className="flex flex-col md:flex-row md:items-center justify-between gap-6 relative z-10">
                      <div className="space-y-2">
                        <span className="text-[11px] font-mono uppercase tracking-widest text-[#ffafd6] font-semibold">
                          Official Safety Desk
                        </span>
                        <h3 className="text-xl font-bold text-white">
                          Musica — Community Safety and Support
                        </h3>
                        <div className="pt-1 text-xs sm:text-sm text-white/70 space-y-1">
                          <p>
                            <span className="text-white/45">Operator:</span> Musica team
                          </p>
                          <p>
                            <span className="text-white/45">Headquarters:</span> Cork, Ireland
                          </p>
                          <p>
                            <span className="text-white/45">Jurisdiction:</span> European Union &amp; Worldwide
                          </p>
                        </div>
                      </div>
                      <div className="flex flex-col sm:flex-row items-start sm:items-center gap-3">
                        <a
                          href="mailto:support.musica@gmail.com"
                          className="inline-flex items-center gap-2 px-5 py-3 rounded-full bg-gradient-to-r from-[#d2459a] to-[#ff2d7a] text-white font-semibold text-xs sm:text-sm hover:opacity-90 transition-opacity shadow-md whitespace-nowrap"
                        >
                          <span className="material-symbols-outlined text-[18px]">mail</span>
                          <span>support.musica@gmail.com</span>
                        </a>
                      </div>
                    </div>
                  </div>
                </section>
    </LegalPageLayout>
  );
};
