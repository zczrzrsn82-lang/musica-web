import React from 'react';
import { Mail } from 'lucide-react';
import { LegalPageLayout } from '../components/LegalPageLayout';
import { NavigateFn } from '../types/navigation';

interface PrivacyPolicyPageProps {
  onNavigate: NavigateFn;
}

export const PrivacyPolicyPage: React.FC<PrivacyPolicyPageProps> = ({ onNavigate }) => {
  return (
    <LegalPageLayout
      currentRoute="/privacy"
      breadcrumbLabel="Privacy Policy"
      eyebrow="Legal & Privacy"
      title="Privacy Policy"
      subtitle="How personal data is collected, obtained, used, stored, protected, and controlled across Musica’s social music ecosystem."
      documentId="MSC-PP-V1.0"
      onNavigate={onNavigate}
    >
            <section className="scroll-mt-24 space-y-4" id="section-1">
              <div className="flex items-baseline gap-3">
                <span className="text-xs font-mono font-bold text-[#ffafd6]">01.</span>
                <h2 className="text-xl sm:text-2xl font-bold text-white">
                  Introduction and Scope
                </h2>
              </div>
              <p>
                Musica (“Musica”, “we”, “us” or “our”) is a social music discovery and interaction platform designed to enable users to explore their musical interests, connect with others, participate in group experiences and manage their music-related activity.
              </p>
              <p>
                We recognise that the protection of personal data is fundamental to the trust placed in our service.
              </p>
              <p>
                This Privacy Policy explains how personal data is collected, obtained, used, stored, disclosed, retained and otherwise processed when individuals access or use Musica, including its mobile applications, associated websites, support services and connected features.
              </p>
              <p>
                We process personal data in accordance with applicable data protection legislation, including Regulation (EU) 2016/679 (the General Data Protection Regulation, or “GDPR”) and the Data Protection Act 2018 of Ireland.
              </p>
              <p>
                This Policy should be read alongside Musica’s Terms of Service, Community Guidelines and any additional privacy notices presented in connection with particular features.
              </p>
            </section>

            <section className="scroll-mt-24 space-y-4">
              <h2 className="text-lg sm:text-xl font-headline font-semibold text-white tracking-tight">
                2. Identity of the Data Controller
              </h2>
              <p>For the purposes of applicable data protection legislation, Musica is presently operated by:</p>
              <div className="text-xs sm:text-sm font-mono bg-white/[0.03] border border-white/[0.08] p-4 rounded-lg space-y-1 text-neutral-300 break-words">
                <p className="font-semibold text-white font-body text-sm sm:text-base">
                  Rhys Kavanagh
                </p>
                <p>Individual operator of Musica</p>
                <p>Cork, Ireland</p>
                <p>
                  Privacy and support contact:{' '}
                  <a href="mailto:support.musica@gmail.com" className="text-primary hover:underline">
                    support.musica@gmail.com
                  </a>
                </p>
              </div>
              <p>
                The operator determines the purposes and essential means of processing personal data in connection with Musica, except where another party acts as an independent controller.
              </p>
              <p>
                The complete contact particulars required by applicable law, including any required postal address, must be confirmed before publication.
              </p>
              <p>
                Where a third-party provider independently determines how it processes personal data, that provider’s own privacy terms may also apply.
              </p>
            </section>

            <section className="scroll-mt-24 space-y-4">
              <h2 className="text-lg sm:text-xl font-headline font-semibold text-white tracking-tight">
                3. Categories of Personal Data
              </h2>
              <p>
                Depending on the services used and permissions granted, Musica may process the following categories of information.
              </p>
              <div className="space-y-4 mt-4">
                <div className="p-4 rounded-lg bg-white/[0.02] border border-white/[0.06] space-y-1.5">
                  <h3 className="text-white font-headline font-semibold text-sm sm:text-base">
                    3.1 Account and identity information
                  </h3>
                  <p className="text-neutral-300">
                    Account identifiers, usernames, display names, profile settings, authentication provider identifiers, account status and information required to maintain account access.
                  </p>
                </div>
                <div className="p-4 rounded-lg bg-white/[0.02] border border-white/[0.06] space-y-1.5">
                  <h3 className="text-white font-headline font-semibold text-sm sm:text-base">
                    3.2 Profile and social information
                  </h3>
                  <p className="text-neutral-300">
                    Profile photographs, avatars, banners, biographies, selected social links, friendship relationships, group memberships and profile visibility preferences.
                  </p>
                </div>
                <div className="p-4 rounded-lg bg-white/[0.02] border border-white/[0.06] space-y-1.5">
                  <h3 className="text-white font-headline font-semibold text-sm sm:text-base">
                    3.3 Music information
                  </h3>
                  <p className="text-neutral-300">
                    Where the relevant feature is enabled and access is authorised, Musica may process music library information, track identifiers, artists, albums, artwork references, genres, playlists, listening events, timestamps, recognition results and music preferences.
                  </p>
                </div>
                <div className="p-4 rounded-lg bg-white/[0.02] border border-white/[0.06] space-y-1.5">
                  <h3 className="text-white font-headline font-semibold text-sm sm:text-base">
                    3.4 Communications and user-generated content
                  </h3>
                  <p className="text-neutral-300">
                    Information contained in messages, group discussions, shared music cards, user submissions, reports, appeals and support correspondence.
                  </p>
                  <p className="text-neutral-400 text-xs sm:text-sm">
                    The visibility of such information depends on the feature and applicable privacy controls.
                  </p>
                </div>
                <div className="p-4 rounded-lg bg-white/[0.02] border border-white/[0.06] space-y-1.5">
                  <h3 className="text-white font-headline font-semibold text-sm sm:text-base">
                    3.5 Technical and security information
                  </h3>
                  <p className="text-neutral-300">
                    Information reasonably necessary to operate, troubleshoot and protect the service, potentially including device characteristics, application version, error reports, authentication events and security logs.
                  </p>
                </div>
                <div className="p-4 rounded-lg bg-white/[0.02] border border-white/[0.06] space-y-1.5">
                  <h3 className="text-white font-headline font-semibold text-sm sm:text-base">
                    3.6 Optional information
                  </h3>
                  <p className="text-neutral-300">
                    Where applicable, Musica may process contact-matching information, approximate location, optional analytics records and personalisation preferences.
                  </p>
                </div>
              </div>
              <p>
                We seek to limit the collection and use of personal data to what is reasonably necessary for specified and legitimate purposes.
              </p>
            </section>

            <section className="scroll-mt-24 space-y-4">
              <h2 className="text-lg sm:text-xl font-headline font-semibold text-white tracking-tight">
                4. Purposes and Lawful Bases of Processing
              </h2>
              <p>
                Musica processes personal data only where an appropriate lawful basis under Article 6 GDPR has been identified.
              </p>
              <p>The principal processing purposes and proposed lawful bases are as follows:</p>
              <div className="overflow-x-auto rounded-lg border border-white/[0.06] bg-white/[0.02]">
                <table className="w-full text-left text-xs sm:text-sm">
                  <thead className="bg-white/[0.04] text-white border-b border-white/[0.08]">
                    <tr>
                      <th className="p-3 sm:p-4 font-semibold font-headline">Processing Purpose</th>
                      <th className="p-3 sm:p-4 font-semibold font-headline">
                        Lawful Basis (GDPR Article 6)
                      </th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-white/[0.06] text-neutral-300">
                    <tr>
                      <td className="p-3 sm:p-4">
                        Account registration, authentication and essential service delivery
                      </td>
                      <td className="p-3 sm:p-4 font-mono text-primary-fixed-dim">
                        Performance of a contract, Article 6(1)(b)
                      </td>
                    </tr>
                    <tr>
                      <td className="p-3 sm:p-4">User-requested social and music features</td>
                      <td className="p-3 sm:p-4 font-mono text-primary-fixed-dim">
                        Performance of a contract, where processing is objectively necessary
                      </td>
                    </tr>
                    <tr>
                      <td className="p-3 sm:p-4">Optional product analytics</td>
                      <td className="p-3 sm:p-4 font-mono text-primary-fixed-dim">
                        Consent, Article 6(1)(a)
                      </td>
                    </tr>
                    <tr>
                      <td className="p-3 sm:p-4">Optional music personalisation</td>
                      <td className="p-3 sm:p-4 font-mono text-primary-fixed-dim">
                        Consent, where applicable
                      </td>
                    </tr>
                    <tr>
                      <td className="p-3 sm:p-4">Optional aggregate music insights</td>
                      <td className="p-3 sm:p-4 font-mono text-primary-fixed-dim">
                        Consent, where applicable
                      </td>
                    </tr>
                    <tr>
                      <td className="p-3 sm:p-4">
                        Fraud prevention and proportionate security monitoring
                      </td>
                      <td className="p-3 sm:p-4 font-mono text-primary-fixed-dim">
                        Legitimate interests, Article 6(1)(f), subject to balancing
                      </td>
                    </tr>
                    <tr>
                      <td className="p-3 sm:p-4">Compliance with applicable legal duties</td>
                      <td className="p-3 sm:p-4 font-mono text-primary-fixed-dim">
                        Legal obligation, Article 6(1)(c)
                      </td>
                    </tr>
                    <tr>
                      <td className="p-3 sm:p-4">Content moderation and community protection</td>
                      <td className="p-3 sm:p-4 font-mono text-primary-fixed-dim">
                        An appropriately assessed lawful basis, depending on the activity
                      </td>
                    </tr>
                  </tbody>
                </table>
              </div>
              <p>
                The lawful basis must be assessed separately for each processing activity. A contractual basis shall not be relied upon merely because processing is described in the Terms of Service.
              </p>
              <p>
                Where consent is required, it shall be requested through a sufficiently clear and specific mechanism. Withdrawal of consent shall not affect the lawfulness of processing undertaken before withdrawal.
              </p>
            </section>

            <section className="scroll-mt-24 space-y-4">
              <h2 className="text-lg sm:text-xl font-headline font-semibold text-white tracking-tight">
                5. Apple Music and Connected Music Services
              </h2>
              <p>
                Musica may offer integrations with Apple Music, Last.fm and other supported music services.
              </p>
              <p>
                Where a user authorises an integration, Musica may retrieve information made available by the relevant provider and permitted by the applicable authorisation.
              </p>
              <p>
                This may include library contents, playlists, music metadata, recognised tracks or available listening activity.
              </p>
              <p>
                Access to a music provider does not necessarily provide access to a user’s complete historical listening records.
              </p>
              <p>
                Music information is processed for the purposes disclosed when the relevant feature is activated, including music discovery, listening displays, personal statistics and Sound Map functionality.
              </p>
              <p>Musica does not require users to provide their Last.fm account passwords.</p>
              <div className="pt-2 space-y-2">
                <h3 className="text-white font-headline font-semibold text-sm sm:text-base">
                  Disconnecting a music service:
                </h3>
                <p>
                  Users may request disconnection of supported music integrations through the relevant account settings.
                </p>
                <p>
                  A disconnection is intended to stop further authorised synchronisation and remove Musica’s stored connection information where technically supported.
                </p>
                <p>
                  Revocation of authorisation granted directly through an external provider may also require action through that provider’s account or device settings.
                </p>
                <p>
                  Previously imported personal data may remain subject to separate retention, deletion or account-management controls. Musica must clearly explain these controls and must not represent an integration as fully disconnected where authorisation or synchronisation remains active.
                </p>
              </div>
            </section>

            <section className="scroll-mt-24 space-y-4">
              <h2 className="text-lg sm:text-xl font-headline font-semibold text-white tracking-tight">
                6. Sound Map and Music Statistics
              </h2>
              <p>
                Sound Map is a music-based feature through which users may explore information about their listening activity, genres, artists and other supported music characteristics.
              </p>
              <p>
                Where personal listening information is necessary to provide a Sound Map feature requested by a user, Musica may process the information required for that functionality, subject to an appropriate lawful basis and any necessary provider permissions.
              </p>
              <p>
                Processing necessary to operate Sound Map is distinct from optional product analytics.
              </p>
              <p>
                Musica may offer additional music statistics and aggregate insights, subject to the applicable privacy settings and lawful basis.
              </p>
              <p>
                Private listening activity must not be published to other users merely because it has been collected for an internal feature.
              </p>
              <p>
                The operation of private listening controls, the qualification of listening events and the retention of historical music information must be accurately reflected in the implemented service.
              </p>
            </section>

            <section className="scroll-mt-24 space-y-4">
              <h2 className="text-lg sm:text-xl font-headline font-semibold text-white tracking-tight">
                7. Personalisation and User Preferences
              </h2>
              <p>
                Musica may offer optional personalised music experiences based on information such as genres, artists, playlists and permitted listening activity.
              </p>
              <p>
                Where personalisation relies upon consent, the feature must remain disabled until valid consent has been obtained.
              </p>
              <p>
                Users must be provided with an accessible mechanism for withdrawing that consent.
              </p>
              <p>
                Withdrawal shall stop future processing for the relevant consent-based purpose, subject to applicable legal exceptions and technical completion of the withdrawal process.
              </p>
              <p>
                Personalisation preferences must remain separate from unrelated analytics and marketing permissions.
              </p>
            </section>

            <section className="scroll-mt-24 space-y-4">
              <h2 className="text-lg sm:text-xl font-headline font-semibold text-white tracking-tight">
                8. Profiles, Friends and Group Communications
              </h2>
              <p>
                Musica enables users to maintain profiles, establish social connections and participate in group interactions.
              </p>
              <p>
                Information may be visible to other users according to the relevant feature and selected privacy settings.
              </p>
              <p>
                Musica shall not treat a private profile as authorisation to disclose otherwise restricted information.
              </p>
              <p>
                Group communications and associated content may be processed to deliver the requested communication service, maintain its integrity and enforce applicable Community Guidelines.
              </p>
              <p>
                Users should exercise appropriate care when sharing personal information with others, including within groups.
              </p>
            </section>

            <section className="scroll-mt-24 space-y-4">
              <h2 className="text-lg sm:text-xl font-headline font-semibold text-white tracking-tight">
                9. Contacts and Suggested Friends
              </h2>
              <p>
                Where supported and expressly permitted, Musica may access selected contact information to identify potential connections between existing users.
              </p>
              <p>Contact access is optional.</p>
              <p>
                Musica does not automatically establish friendships or send friend requests solely because a contact match has been identified.
              </p>
              <p>
                The information accessed, any server-side matching process, whether identifiers are transformed or retained, and the applicable deletion arrangements must be disclosed accurately before this feature is enabled.
              </p>
            </section>

            <section className="scroll-mt-24 space-y-4">
              <h2 className="text-lg sm:text-xl font-headline font-semibold text-white tracking-tight">
                10. Connected Social Platforms
              </h2>
              <p>
                Musica may support connections or sharing interactions with services such as Snapchat, Google and other compatible platforms.
              </p>
              <p>
                Certain integrations may involve transferring selected content or identifiers to an external service following a user action.
              </p>
              <p>
                Where a user elects to share content through another platform, the receiving platform may process that content under its own privacy terms.
              </p>
              <p>
                Musica shall not represent a platform connection as authorising automatic publication unless that functionality has been separately approved, appropriately disclosed and enabled by the user.
              </p>
            </section>

            <section className="scroll-mt-24 space-y-4">
              <h2 className="text-lg sm:text-xl font-headline font-semibold text-white tracking-tight">
                11. Device Permissions and Location
              </h2>
              <p>Musica may request access to device capabilities where required for particular features, including:</p>
              <ul className="list-disc list-inside space-y-1.5 pl-2 text-neutral-300">
                <li>Music-library access.</li>
                <li>Notifications.</li>
                <li>Contacts.</li>
                <li>Photo-library access.</li>
                <li>Microphone access.</li>
                <li>Approximate location, where applicable.</li>
              </ul>
              <p>Location information may be used for optional features such as Live Atmosphere.</p>
              <p>
                Permissions may generally be reviewed or withdrawn through the device’s operating-system settings.
              </p>
              <p>
                Refusing a permission may prevent the relevant feature from functioning but should not unnecessarily restrict unrelated functionality.
              </p>
            </section>

            <section className="scroll-mt-24 space-y-4">
              <h2 className="text-lg sm:text-xl font-headline font-semibold text-white tracking-tight">
                12. Safety, Content Moderation and Musica Intelligence
              </h2>
              <p>
                Musica may process reports, user-generated content, relevant account information and security records for the purposes of preventing abuse, investigating suspected violations and protecting users.
              </p>
              <p>
                Musica Intelligence (“MI”) may assist with identifying content requiring moderation review.
              </p>
              <p>
                Automated systems may produce inaccurate results. Appropriate safeguards should therefore be implemented to address erroneous classifications and disproportionate enforcement.
              </p>
              <p>
                Where a moderation decision restricts an account, Musica should provide information concerning the action, its duration where applicable, the relevant policy basis and available review or appeal procedures, subject to legitimate safety and confidentiality limitations.
              </p>
              <p>
                Any use of solely automated decision-making that produces legal or similarly significant effects must be assessed under Article 22 GDPR and any other applicable legislation.
              </p>
              <p>
                The availability of human review, the role of automated systems and the consequences of moderation decisions must be described accurately.
              </p>
            </section>

            <section className="scroll-mt-24 space-y-4">
              <h2 className="text-lg sm:text-xl font-headline font-semibold text-white tracking-tight">
                13. Children and Musica Junior
              </h2>
              <p>
                Musica recognises that children merit particular protection in relation to personal-data processing.
              </p>
              <p>
                Age-appropriate privacy information and safeguards must be provided wherever Musica offers services to children.
              </p>
              <p>
                In Ireland, the digital age of consent is 16 for relevant consent-based processing in connection with information society services. Different rules may apply in other jurisdictions.
              </p>
              <p>
                Where parental authorisation is legally required, Musica must implement an appropriate process before undertaking the relevant processing.
              </p>
              <p>
                Musica Junior is intended to provide a more restricted experience with enhanced privacy and safety protections.
              </p>
              <p>
                Subject to verification of the implemented service, these protections are intended to include restrictions on behavioural tracking, optional analytics and unnecessary profiling.
              </p>
              <p>
                Musica must clearly disclose the applicable eligibility requirements, available features, parental controls where relevant, and any differences in data processing between standard and Junior accounts.
              </p>
              <p>
                Children’s personal information must not be used for purposes incompatible with the safeguards applicable to their accounts.
              </p>
            </section>

            <section className="scroll-mt-24 space-y-4">
              <h2 className="text-lg sm:text-xl font-headline font-semibold text-white tracking-tight">
                14. Analytics and Service Improvement
              </h2>
              <p>
                Musica may offer optional product analytics to understand application performance and broad usage patterns.
              </p>
              <p>
                According to the currently described design, optional analytics uses pseudonymous session identifiers and limits administrative reporting to aggregated activity measures.
              </p>
              <p>Pseudonymised data remains personal data where individuals can reasonably be identified.</p>
              <p>Optional analytics must not begin before the applicable consent has been obtained.</p>
              <p>
                Where consent is withdrawn, Musica must cease the relevant processing and implement its disclosed deletion or retention arrangements.
              </p>
              <p>
                Service-essential diagnostics and security records must be assessed separately from optional analytics.
              </p>
            </section>

            <section className="scroll-mt-24 space-y-4">
              <h2 className="text-lg sm:text-xl font-headline font-semibold text-white tracking-tight">
                15. Advertising and Communications
              </h2>
              <p>Musica may display advertising or promotional material.</p>
              <p>
                The use of personal information for advertising, including any personalisation, measurement or disclosure to advertising partners, must be explained in a separate and sufficiently detailed notice where applicable.
              </p>
              <p>
                Where consent is legally required for advertising technologies or related tracking, such processing must not begin before valid consent is obtained.
              </p>
              <p>
                Musica may also issue communications necessary for account administration, security, moderation, service changes and other legitimate operational purposes.
              </p>
              <p>
                Optional promotional communications must comply with applicable marketing and electronic communications requirements.
              </p>
            </section>

            <section className="scroll-mt-24 space-y-4">
              <h2 className="text-lg sm:text-xl font-headline font-semibold text-white tracking-tight">
                16. Service Providers and Disclosure of Information
              </h2>
              <p>
                Musica may engage third-party service providers to assist with hosting, authentication, data storage, content delivery, moderation, application diagnostics and other operational functions.
              </p>
              <p>
                Such providers may act as processors on Musica’s behalf or, in appropriate circumstances, as independent controllers.
              </p>
              <p>
                Where processors are engaged, Musica must establish the contractual and organisational safeguards required by Article 28 GDPR.
              </p>
              <p>
                Personal information may also be disclosed where required by applicable law, where necessary to establish or defend legal claims, or where another valid legal basis permits disclosure.
              </p>
              <p>
                Musica does not grant third parties unrestricted access to personal information merely because they provide technical services.
              </p>
              <p>
                The actual categories of recipients and relevant providers must be identified in the final published notice.
              </p>
            </section>

            <section className="scroll-mt-24 space-y-4">
              <h2 className="text-lg sm:text-xl font-headline font-semibold text-white tracking-tight">
                17. International Data Transfers
              </h2>
              <p>
                Musica may use service providers whose infrastructure, personnel or subprocessors operate outside Ireland or the European Economic Area.
              </p>
              <p>
                Where personal data is transferred internationally, Musica must ensure that an applicable transfer mechanism and any necessary supplementary safeguards are in place.
              </p>
              <p>
                Depending on the circumstances, these may include an adequacy decision or appropriate safeguards under Chapter V GDPR, such as approved Standard Contractual Clauses.
              </p>
              <p>
                The final policy must identify applicable transfers, relevant safeguards and how users may obtain further information.
              </p>
            </section>

            <section className="scroll-mt-24 space-y-4">
              <h2 className="text-lg sm:text-xl font-headline font-semibold text-white tracking-tight">
                18. Storage and Information Security
              </h2>
              <p>
                Musica seeks to apply appropriate technical and organisational measures having regard to the nature, scope, context and risks of its processing activities.
              </p>
              <p>
                Such measures may include authenticated access, server-side authorisation, restricted administrative privileges, secure communications, appropriate credential handling, monitoring and incident-response procedures.
              </p>
              <p>
                Access to personal data should be limited to persons and systems requiring it for authorised purposes.
              </p>
              <p>No digital service can guarantee absolute security.</p>
              <p>
                Where a personal-data breach occurs, Musica will assess and fulfil its notification obligations under Articles 33 and 34 GDPR where applicable.
              </p>
            </section>

            <section className="scroll-mt-24 space-y-4">
              <h2 className="text-lg sm:text-xl font-headline font-semibold text-white tracking-tight">
                19. Retention of Personal Data
              </h2>
              <p>
                Personal data shall not be retained in identifiable form for longer than necessary for the purposes for which it is processed, except where continued retention is justified by an applicable lawful basis or legal requirement.
              </p>
              <p>
                Retention periods may differ according to the nature and purpose of the information.
              </p>
              <p>
                These categories include account information, music records, communications, moderation records, security logs, optional analytics, support correspondence and backup information.
              </p>
              <div className="pt-2 space-y-2">
                <h3 className="text-white font-headline font-semibold text-sm sm:text-base">
                  Account deletion:
                </h3>
                <p>
                  Under Musica’s currently described account-deletion procedure, an account enters a recoverable deactivated state for 20 days following a deletion request.
                </p>
                <p>
                  During that period, signing back in may permit restoration of the account.
                </p>
                <p>
                  Following expiry of the recovery period, Musica is intended to commence or complete deletion in accordance with its documented retention arrangements, subject to lawful exceptions.
                </p>
                <p>
                  The precise deletion timetable, treatment of backups, remaining records and any exceptions must be verified and disclosed before publication.
                </p>
                <p>Logging out of Musica does not constitute deletion of an account.</p>
              </div>
            </section>

            <section className="scroll-mt-24 space-y-4">
              <h2 className="text-lg sm:text-xl font-headline font-semibold text-white tracking-tight">
                20. Your Data Protection Rights
              </h2>
              <p>
                Subject to applicable conditions and exemptions, individuals may have the following rights under the GDPR:
              </p>
              <ul className="list-disc list-inside space-y-1.5 pl-2 text-neutral-300">
                <li>The right to access their personal data.</li>
                <li>The right to request correction of inaccurate information.</li>
                <li>The right to request erasure.</li>
                <li>The right to request restriction of processing.</li>
                <li>The right to object to certain processing.</li>
                <li>The right to data portability where applicable.</li>
                <li>The right to withdraw consent.</li>
                <li>Rights relating to qualifying automated individual decision-making.</li>
              </ul>
              <p>
                Requests may be submitted to{' '}
                <a href="mailto:support.musica@gmail.com" className="text-primary hover:underline">
                  support.musica@gmail.com
                </a>
                .
              </p>
              <p>
                Musica may request proportionate information to verify the identity of a person making a request where necessary.
              </p>
              <p>
                Requests shall be handled within the periods required by applicable law, generally within one month, subject to lawful extensions.
              </p>
              <p>
                Individuals also have the right to lodge a complaint with a competent supervisory authority, including the Irish Data Protection Commission.
              </p>
              <p>
                Data Protection Commission:{' '}
                <a
                  href="https://www.dataprotection.ie"
                  target="_blank"
                  rel="noopener noreferrer"
                  className="text-primary hover:underline"
                >
                  https://www.dataprotection.ie
                </a>
              </p>
            </section>

            <section className="scroll-mt-24 space-y-4">
              <h2 className="text-lg sm:text-xl font-headline font-semibold text-white tracking-tight">
                21. Privacy Settings and User Control
              </h2>
              <p>
                Musica aims to provide accessible controls for managing account information, profile visibility, connected services, optional analytics, personalisation, communications and account deletion.
              </p>
              <p>
                Controls must accurately reflect the processing occurring within the application and associated backend services.
              </p>
              <p>
                Disabling an optional processing activity must not merely change the appearance of a setting while the relevant processing continues.
              </p>
              <p>
                Where technically or legally necessary, certain controls may require additional steps or confirmation.
              </p>
            </section>

            <section className="scroll-mt-24 space-y-4">
              <h2 className="text-lg sm:text-xl font-headline font-semibold text-white tracking-tight">
                22. Changes to this Privacy Policy
              </h2>
              <p>
                Musica may revise this Privacy Policy to reflect changes in functionality, data-processing activities, applicable law or operational arrangements.
              </p>
              <p>The effective date shall be updated when a revised policy takes effect.</p>
              <p>
                Where changes materially affect the processing of personal data, users shall receive appropriate notice before the changes take effect, where required by law.
              </p>
              <p>
                Where a change requires fresh consent, Musica shall obtain that consent before commencing the relevant processing.
              </p>
            </section>

            <section className="scroll-mt-24 space-y-4">
              <h2 className="text-lg sm:text-xl font-headline font-semibold text-white tracking-tight">
                23. Contact and Complaints
              </h2>
              <p>
                Questions concerning this Privacy Policy, the processing of personal data or the exercise of data protection rights may be directed to:
              </p>
              {/* Unified Contact Card */}
              <div className="p-6 sm:p-8 rounded-2xl bg-white/[0.03] border border-white/10 shadow-xl relative overflow-hidden">
                <div className="flex flex-col md:flex-row md:items-center justify-between gap-6 relative z-10">
                  <div className="space-y-2">
                    <span className="text-[11px] font-mono uppercase tracking-widest text-[#ffafd6] font-semibold">
                      Official Privacy Desk
                    </span>
                    <h3 className="text-xl font-bold text-white">
                      Musica — Privacy and Support
                    </h3>
                    <div className="pt-1 text-xs sm:text-sm text-white/70 space-y-1">
                      <p>
                        <span className="text-white/45">Operator:</span> Rhys Kavanagh (Musica team)
                      </p>
                      <p>
                        <span className="text-white/45">Headquarters:</span> Cork, Ireland
                      </p>
                      <p>
                        <span className="text-white/45">Supervisory Authority:</span>{' '}
                        <a
                          href="https://www.dataprotection.ie"
                          target="_blank"
                          rel="noopener noreferrer"
                          className="text-[#ffafd6] hover:underline"
                        >
                          Irish Data Protection Commission
                        </a>
                      </p>
                    </div>
                  </div>
                  <div>
                    <a
                      href="mailto:support.musica@gmail.com"
                      className="inline-flex items-center gap-2 px-5 py-3 rounded-full bg-gradient-to-r from-[#d2459a] to-[#ff2d7a] text-white font-semibold text-xs sm:text-sm hover:opacity-90 transition-opacity shadow-md whitespace-nowrap"
                    >
                      <Mail className="w-[18px] h-[18px] shrink-0" aria-hidden="true" />
                      <span>support.musica@gmail.com</span>
                    </a>
                  </div>
                </div>
              </div>
              <p>
                Users may also contact the Irish Data Protection Commission through its official website.
              </p>
            </section>
    </LegalPageLayout>
  );
};
