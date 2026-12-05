// Which skills become videos (5/12/2026, Marco: «correggili»). On 5/12 the nightly run published «onboarding» and
// «referrals» from a marketing skill pack: the channel is about free AI models and developer tools, so marketing,
// sales and growth skills bring the wrong audience. They stay in the site catalogue, but no video.
const FUORI = /\b(onboarding|referrals?|pricing|paywalls?|churn|copywriting|copy[- ]editing|cold[- ]emails?|emails? sequences?|newsletters?|sales|prospecting|lead magnets?|popups?|signups?|sign[- ]up flows?|ads?|advertising|marketing|seo|social media|influencers?|public relations|launch(?:es)? strategy|co[- ]marketing|revops|customer research|conversion rate|cro|a\/b tests?)\b/i;

export const inTema = (card) => !FUORI.test(`${card.name || ''} ${card.titolo || ''} ${card.descr || ''}`);
