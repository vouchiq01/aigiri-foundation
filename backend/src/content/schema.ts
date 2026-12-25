import type { Field } from './fields.js'

const t = (key: string, label: string, x: Partial<Field> = {}): Field => ({ key, label, type: 'text', ...x })
const area = (key: string, label: string, x: Partial<Field> = {}): Field => ({ key, label, type: 'textarea', ...x })
const rich = (key: string, label: string, x: Partial<Field> = {}): Field => ({ key, label, type: 'richtext', ...x })
const img = (key: string, label: string, x: Partial<Field> = {}): Field => ({ key, label, type: 'image', ...x })
const alt = (key = 'imageAlt', x: Partial<Field> = {}): Field => ({ key, label: 'Photo description', type: 'text', help: 'One plain sentence, read aloud to blind visitors and used by Google.', ...x })
const link = (key: string, label: string, x: Partial<Field> = {}): Field => ({ key, label, type: 'link', ...x })
const bool = (key: string, label: string, x: Partial<Field> = {}): Field => ({ key, label, type: 'boolean', ...x })
const opts = (...v: [string, string][]) => v.map(([value, label]) => ({ value, label }))
const g = (group: string, ...fields: Field[]) => fields.map((f) => ({ ...f, group }))

export interface Singleton { key: string; label: string; help: string; preview: string; section: 'pages' | 'settings'; ownerOnly?: boolean; fields: Field[] }
export interface Collection {
  key: string; label: string; singular: string; help: string; preview: string
  titleField: string; imageField?: string; fields: Field[]
}

const links: Field[] = [t('label', 'Text', { required: true }), link('href', 'Goes to', { required: true })]
const photos = (key: string, label: string, help = 'Shown whole, never cut. One to three look best.'): Field => ({ key, label, type: 'list', itemLabel: 'photo', help, fields: [img('image', 'Photo', { required: true }), alt()] })

export const HOME_SECTIONS = opts(
  ['campaign', 'The active mission'], ['supporters', 'Supporters'], ['programmes', 'Our Seva'], ['celebrate', 'Birthdays and special days'], ['founder', "Founder's story"], ['process', 'How a child is chosen'],
  ['moments', 'Photo moments'], ['social', 'Instagram and YouTube'], ['events', 'Upcoming events'], ['reviews', 'Reviews'],
  ['news', 'News'], ['press', 'In the press'], ['ways', 'Ways to help'], ['trust', 'Registration details'],
)

const pageHead = (key: string, name: string) => g(name, t(`${key}Title`, 'Heading'), area(`${key}Intro`, 'Introduction'))
const pageTop = (key: string, name: string) => [...pageHead(key, name), ...g(name, photos(`${key}Photos`, 'Photos at the top'))]

export const singletons: Singleton[] = [
  {
    key: 'home', label: 'Home page', help: 'Everything on the first page, from the big photo down.', preview: '/', section: 'pages',
    fields: [
      ...g('First screen', t('heroTitle', 'Headline', { required: true }), area('heroText', 'Text under the headline'), img('heroImage', 'Main photo', { required: true, help: 'Shown whole, never cut. Close to square looks best.' }), alt('heroImageAlt'),
        img('heroPhoneImage', 'Main photo on phones', { help: 'Fills the width of the phone, whole. Leave empty to show the photo of the active mission.' }), alt('heroPhoneImageAlt', { label: 'Description of the phone photo' }),
        t('heroPrimaryLabel', 'First button text'), link('heroPrimaryLink', 'First button goes to'), t('heroSecondaryLabel', 'Second button text'), link('heroSecondaryLink', 'Second button goes to')),
      ...g('Order of sections', { key: 'sections', label: 'Sections on the page', type: 'list', itemLabel: 'section', help: 'Drag to change the order. Switch one off to hide it.', fields: [
        { key: 'key', label: 'Section', type: 'select', options: HOME_SECTIONS }, bool('visible', 'Show it', { default: true })] }),
      ...g('The active mission', t('campaignTitle', 'Heading'), area('campaignText', 'Text')),
      ...g('Supporters', t('supportersTitle', 'Heading'), area('supportersText', 'Text')),
      ...g('Our Seva', t('programmesTitle', 'Heading'), area('programmesText', 'Text')),
      ...g('Birthdays and special days', t('celebrateTitle', 'Heading'), area('celebrateText', 'Text'), t('celebrateLabel', 'Button text'), img('celebrateImage', 'Photo'), alt('celebrateImageAlt')),
      ...g("Founder's story", t('founderQuote', 'Big quote'), area('founderText', 'Text'), t('founderName', 'Name'), t('founderRole', 'Role'), img('founderImage', 'Photo'), alt('founderImageAlt'), t('founderLinkLabel', 'Link text')),
      ...g('How a child is chosen', t('processTitle', 'Heading'), area('processText', 'Text'), { key: 'processSteps', label: 'Steps', type: 'list', itemLabel: 'step', fields: [t('title', 'Step', { required: true }), area('text', 'Explanation')] }),
      ...g('Photo moments', t('momentsTitle', 'Heading'), area('momentsText', 'Text')),
      ...g('Instagram and YouTube', t('socialTitle', 'Heading'), area('socialText', 'Text')),
      ...g('Reviews', t('reviewsTitle', 'Heading'), area('reviewsText', 'Text')),
      ...g('Events, news and press', t('eventsTitle', 'Events heading'), t('newsTitle', 'News heading'), t('pressTitle', 'Press heading')),
      ...g('Ways to help', t('waysTitle', 'Heading'), { key: 'ways', label: 'Ways', type: 'list', itemLabel: 'way', fields: [t('title', 'Title', { required: true }), area('text', 'Text'), t('linkLabel', 'Link text'), link('link', 'Goes to')] }),
      ...g('Registration details', t('trustTitle', 'Heading'), area('trustText', 'Text')),
    ],
  },
  {
    key: 'about', label: 'About page', help: "The foundation's story, vision and mission.", preview: '/about', section: 'pages',
    fields: [
      ...g('Top of page', t('title', 'Heading', { required: true }), area('intro', 'Introduction'), img('image', 'Photo'), alt()),
      ...g('Story', t('storyTitle', 'Heading'), rich('story', 'Story'), img('storyImage', 'Photo'), alt('storyImageAlt'), t('storyQuote', 'Pulled-out quote')),
      ...g('Vision and mission', area('vision', 'Vision'), area('mission', 'Mission')),
      ...g('What we focus on', t('focusTitle', 'Heading'), { key: 'focus', label: 'Focus areas', type: 'list', itemLabel: 'area', fields: [t('title', 'Title', { required: true }), area('text', 'Text')] }),
      ...g('Global goals', t('goalsTitle', 'Heading'), area('goalsText', 'Text'), { key: 'goals', label: 'UN goals', type: 'list', itemLabel: 'goal', fields: [t('number', 'Goal number'), t('title', 'Goal name', { required: true })] }),
    ],
  },
  {
    key: 'pages', label: 'Other page headings', help: 'Headings and introductions on the remaining pages.', preview: '/programmes', section: 'pages',
    fields: [
      ...pageTop('programmes', 'Our Seva'), ...pageTop('campaigns', 'Missions'),
      ...g('Missions', t('activeTitle', 'Active missions: heading'), area('activeText', 'Active missions: text'), t('successTitle', 'Successful missions: heading'), area('successText', 'Successful missions: text'), area('successEmpty', 'Successful missions: shown while there are none'), t('pastTitle', 'Past missions: heading'), area('pastText', 'Past missions: text')),
      ...pageTop('stories', 'News and events'), ...pageTop('media', 'Photos and videos'), ...pageTop('involved', 'Get involved'), ...pageTop('contact', 'Contact'), ...pageTop('reviews', 'Reviews'),
      ...pageTop('help', 'Ask for help'), ...g('Ask for help', { key: 'helpRules', label: 'Rules shown before the form', type: 'list', itemLabel: 'rule', fields: [t('title', 'Title', { required: true }), area('text', 'Text')] }),
      ...pageTop('blood', 'Blood donors'), ...pageHead('volunteer', 'Volunteer form'),
    ],
  },
  {
    key: 'celebrate', label: 'Birthdays and special days', help: 'The page that invites people to give on a birthday, an anniversary or in memory of someone.', preview: '/celebrate', section: 'pages',
    fields: [
      ...g('Top of page', t('title', 'Heading', { required: true }), area('intro', 'Introduction'), photos('photos', 'Photos at the top')),
      ...g('Occasions', t('occasionsTitle', 'Heading'), { key: 'occasions', label: 'Occasions', type: 'list', itemLabel: 'occasion', help: 'Donors can also choose these while paying.', fields: [t('name', 'Name', { required: true, help: 'Short, like: Birthday' }), t('title', 'Heading', { required: true }), area('text', 'Text'), t('ask', 'Question for the donor', { help: 'Example: Whose birthday is it?' }), t('thanks', 'Wish shown after giving'), t('wish', 'Wish in the moving bar', { help: '{name} becomes the name the donor wrote. Without a name that part is left out.' })] }),
      ...g('Ways to celebrate', t('ideasTitle', 'Heading'), area('ideasText', 'Text'), { key: 'ideas', label: 'Ideas', type: 'list', itemLabel: 'idea', fields: [t('title', 'Title', { required: true }), area('text', 'Text'), img('image', 'Photo'), alt()] }),
      ...g('Wishes', t('wishesTitle', 'Heading above recent celebrations')),
      ...g('Plan a visit', t('visitTitle', 'Heading'), area('visitText', 'Text')),
    ],
  },
  {
    key: 'donate', label: 'Donate page and payment details', help: 'UPI, bank account, suggested amounts and tax notes. Check every number twice: donors pay to what is written here.', preview: '/donate', section: 'settings', ownerOnly: true,
    fields: [
      ...g('Page text', t('title', 'Heading', { required: true }), area('intro', 'Introduction'), img('image', 'Photo'), alt()),
      ...g('Amounts', { key: 'amounts', label: 'Suggested amounts', type: 'list', itemLabel: 'amount', fields: [{ key: 'value', label: 'Amount in rupees', type: 'number' }, t('note', 'Short note (optional)')] }),
      ...g('UPI', t('upiId', 'UPI ID'), t('upiName', 'Name shown while paying')),
      ...g('Bank transfer (shown only when all are filled)', t('bankName', 'Bank'), t('accountName', 'Account name'), t('accountNumber', 'Account number'), t('ifsc', 'IFSC code')),
      ...g('Tax and refunds', area('taxNote', 'Tax benefit note'), area('refundNote', 'Refund note'), t('foreignNote', 'Note for donors outside India')),
      ...g('Supporters', bool('showDonors', 'Show supporters on the website', { default: true, help: 'The moving bar, the names of supporters and the latest gifts. Only confirmed donations. People who chose to stay anonymous are never named.' }), t('topTitle', 'Supporters: heading'), area('topText', 'Supporters: text'), area('topEmpty', 'Shown while there are no gifts yet')),
    ],
  },
  {
    key: 'site', label: 'Contact, logo and registration', help: 'Used in the header, footer and contact page.', preview: '/contact', section: 'settings', ownerOnly: true,
    fields: [
      ...g('Name and logo', t('name', 'Name', { required: true }), t('nameLocal', 'Name in Kannada'), t('tagline', 'Tagline'), img('logo', 'Round logo'), img('logoFull', 'Full logo'), area('about', 'Short description in the footer')),
      ...g('Contact', t('phone', 'Phone'), t('whatsapp', 'WhatsApp number', { help: 'With country code, digits only. Example: 918660028048' }), { key: 'email', label: 'Email', type: 'email' }, area('address', 'Address'), link('mapUrl', 'Google Maps link')),
      ...g('Social links', link('instagram', 'Instagram'), link('youtube', 'YouTube'), link('facebook', 'Facebook')),
      ...g('Moving bar at the very top', bool('tickerOn', 'Show the moving bar', { default: true, help: 'Shows the latest confirmed gifts first, then the notice and the lines below.' }), bool('noticeOn', 'Show the notice'), t('noticeText', 'Notice'), t('noticeLinkLabel', 'Link text'), link('noticeLink', 'Goes to'),
        { key: 'tickerLines', label: 'More lines', type: 'list', itemLabel: 'line', fields: [t('text', 'Text', { required: true }), link('href', 'Goes to')] }),
      ...g('Highlight the active mission', bool('missionButton', 'Blinking button in the header', { default: true, help: 'Follows the mission marked "Active mission" under Missions. With none active, nothing is shown. On phones the floating button takes its place.' }), t('missionLabel', 'Button text', { help: "{name} becomes the child's name." }),
        bool('missionPopup', 'Big pop-up in the middle of the screen', { default: true, help: 'Opens once a day for each visitor. It waits while someone is paying, typing or asking for help, and stays away for a month after a gift.' }), { key: 'popupAfter', label: 'Opens after this many seconds', type: 'number', help: '5 is a good start. Not less than 3.' }, t('popupTitle', 'Pop-up heading', { help: "{name} becomes the child's name." }),
        bool('missionCard', 'Small card in the corner', { default: true, help: 'A floating button until the visitor opens it. On days without the big pop-up it slides in by itself.' }), t('missionTitle', 'Small line at the top of the pop-up and the card')),
      ...g('Asking permission', bool('permissionOn', 'Ask before remembering anything', { default: true, help: 'A small question at the bottom of the screen on the first visit. Until someone agrees, nothing is remembered on their phone or computer, and nothing is loaded from Instagram.' }), area('permissionText', 'Question')),
      ...g('Small amounts together', bool('togetherOn', 'Show "if this many people give ₹100 each"', { default: true, help: 'Worked out from the goal and the raised amount of the active mission, so keep those correct. Shown in the pop-up, on the mission page, in the corner card and while paying.' }),
        t('togetherTitle', 'Heading on the mission page', { help: "{name} becomes the child's name." }), area('togetherText', 'Text on the mission page'), { key: 'togetherAmounts', label: 'Amounts to choose from (up to four)', type: 'list', itemLabel: 'amount', fields: [{ key: 'value', label: 'Amount in rupees', type: 'number' }] },
        t('togetherPlace', 'Compare with the people of'), { key: 'togetherPopulation', label: 'How many people live there', type: 'number', help: 'Karnataka: 6,10,95,297 in the 2011 Census. Leave empty to hide the hundred lights.' }),
      ...g('Registration', { key: 'registrations', label: 'Registration numbers', type: 'list', itemLabel: 'registration', fields: [t('label', 'Name', { required: true }), t('value', 'Number'), t('note', 'Note')] }),
      ...g('Google and sharing', t('seoTitle', 'Title in Google'), area('seoText', 'Description in Google'), img('shareImage', 'Photo when the site is shared on WhatsApp')),
    ],
  },
  {
    key: 'menu', label: 'Menus', help: 'Links in the header and the footer.', preview: '/', section: 'settings', ownerOnly: true,
    fields: [
      ...g('Header', { key: 'header', label: 'Links', type: 'list', itemLabel: 'link', fields: [...links, { key: 'sub', label: 'Links that open under it (optional)', type: 'list', itemLabel: 'link', fields: links }] }, t('donateLabel', 'Donate button text'), link('donateLink', 'Donate button goes to')),
      ...g('Footer', { key: 'footer', label: 'Links', type: 'list', itemLabel: 'link', fields: [...links, t('group', 'Column heading', { help: 'Links with the same heading stand together.' })] }, { key: 'legal', label: 'Small links at the bottom', type: 'list', itemLabel: 'link', fields: links }),
    ],
  },
  {
    key: 'theme', label: 'Colours', help: 'The colours used across the site.', preview: '/', section: 'settings',
    fields: [
      { key: 'leaf', label: 'Main dark colour', type: 'color', default: '#12382b', help: 'Dark areas and headings. Keep it dark so white text stays readable.' },
      { key: 'marigold', label: 'Donate button colour', type: 'color', default: '#f5a524', help: 'Keep it light: the text on it is dark.' },
      { key: 'help', label: 'Help button colour', type: 'color', default: '#c8321f', help: 'The blinking button for the active mission. Keep it strong: the text on it is white.' },
      { key: 'ribbon', label: 'Ribbon colour', type: 'color', default: '#51318f', help: "The purple from the logo. Used for the founder's story and links." },
      { key: 'mist', label: 'Pale background', type: 'color', default: '#eef4ea' },
    ],
  },
]

export const collections: Collection[] = [
  {
    key: 'campaigns', label: 'Missions', singular: 'mission', help: 'The active mission is shown big on the home page. Change its status to move it to Successful or Past.', preview: '/missions', titleField: 'name', imageField: 'image',
    fields: [
      ...g('Child', t('name', "Child's name", { required: true }), t('headline', 'Headline', { required: true }), area('summary', 'Short summary', { required: true }), { key: 'status', label: 'Status', type: 'select', options: opts(['active', 'Active mission'], ['paused', 'Active, but not collecting now'], ['completed', 'Successful mission'], ['past', 'Past mission']) },
        t('age', 'Age'), t('condition', 'Condition'), t('treatment', 'Treatment needed'), t('place', 'Place')),
      ...g('Photo', img('image', 'Main photo'), alt()),
      ...g('Videos', { key: 'videos', label: 'Instagram and YouTube videos', type: 'list', itemLabel: 'video', help: 'They play on this mission’s page. The first one also opens from a button on the mission’s photo.', fields: [t('title', 'Title', { required: true }), { key: 'url', label: 'Instagram or YouTube link', type: 'link', video: true, required: true, help: 'In Instagram or YouTube press Share, then Copy link, and paste it here. The post must be public. For your own Instagram posts, website embeds must be allowed in the Instagram app’s settings; until then visitors get a button to Instagram.' }, img('cover', 'Cover photo (optional)')] }),
      ...g('Money', { key: 'goal', label: 'Goal in rupees', type: 'number' }, { key: 'raisedBase', label: 'Raised so far outside this website, in rupees', type: 'number', help: 'Cash, bank and UPI collected elsewhere. Confirmed donations made on this website are added automatically. Leave empty to hide the progress bar.' }, { key: 'raisedAsOf', label: 'Amount is correct as of', type: 'date' }),
      ...g('Full story', rich('story', 'Story')),
      ...g('Updates', { key: 'updates', label: 'Updates', type: 'list', itemLabel: 'update', fields: [{ key: 'date', label: 'Date', type: 'date' }, t('title', 'Title', { required: true }), area('text', 'Text'), img('image', 'Photo')] }),
      ...g('Proof', { key: 'documents', label: 'Documents', type: 'list', itemLabel: 'document', help: 'Hospital estimate or letters. Hide personal numbers before uploading.', fields: [t('label', 'Name', { required: true }), { key: 'file', label: 'File', type: 'file' }] }),
    ],
  },
  {
    key: 'programmes', label: 'Our Seva', singular: 'area of work', help: 'The areas the foundation works in. Each has its own page.', preview: '/programmes', titleField: 'title', imageField: 'image',
    fields: [
      ...g('Basics', t('title', 'Title', { required: true }), area('summary', 'Short summary', { required: true }), img('image', 'Main photo', { required: true }), alt()),
      ...g('Page', area('focus', 'Our focus'), rich('body', 'Text'), { key: 'initiatives', label: 'What this includes', type: 'lines', help: 'One per line.' }, t('quote', 'Quote')),
      ...g('Photos', { key: 'photos', label: 'More photos', type: 'list', itemLabel: 'photo', fields: [img('image', 'Photo', { required: true }), alt()] }),
      ...g('Button', t('ctaLabel', 'Button text'), link('ctaLink', 'Goes to')),
    ],
  },
  {
    key: 'gallery', label: 'Photo gallery', singular: 'photo', help: 'Photos on the Photos and videos page. Starred ones also show on the home page.', preview: '/media', titleField: 'caption', imageField: 'image',
    fields: [img('image', 'Photo', { required: true }), t('caption', 'Caption', { required: true }), alt(), { key: 'category', label: 'Album', type: 'select', options: opts(['children', 'Children'], ['health', 'Health'], ['animals', 'Animals'], ['earth', 'Nature'], ['values', 'Yoga and Gita'], ['community', 'Community']) }, bool('featured', 'Star it: show on the home page')],
  },
  {
    key: 'videos', label: 'Videos', singular: 'video', help: 'Add any YouTube video by its link. New videos from your own channel come in by themselves once it is connected.', preview: '/media', titleField: 'title',
    fields: [t('title', 'Title', { required: true }), link('url', 'YouTube link', { required: true }), t('credit', 'Made by'), bool('featured', 'Show on the home page', { default: true })],
  },
  {
    key: 'reviews', label: 'Reviews', singular: 'review', help: 'What families, volunteers and donors say. Visitors can send one from the website; it waits in Messages until you publish it.', preview: '/reviews', titleField: 'name', imageField: 'photo',
    fields: [t('name', 'Name', { required: true }), t('role', 'Who they are', { help: 'Example: Parent, Volunteer, Donor' }), area('text', 'What they said', { required: true }), img('photo', 'Photo (optional)'), link('link', 'Link to the original (optional)')],
  },
  {
    key: 'events', label: 'Events', singular: 'event', help: 'Health camps, blood donation, yoga and Gita shibiras. Past events move down by themselves.', preview: '/stories', titleField: 'title', imageField: 'image',
    fields: [t('title', 'Title', { required: true }), { key: 'date', label: 'Date', type: 'date', required: true }, t('time', 'Time'), t('place', 'Place'), area('summary', 'Short summary'), rich('body', 'Details'), img('image', 'Photo'), alt(), t('ctaLabel', 'Button text'), link('ctaLink', 'Goes to')],
  },
  {
    key: 'news', label: 'News and stories', singular: 'story', help: 'Write updates and stories from the field.', preview: '/stories', titleField: 'title', imageField: 'image',
    fields: [t('title', 'Title', { required: true }), { key: 'date', label: 'Date', type: 'date', required: true }, area('summary', 'Short summary', { required: true }), rich('body', 'Story', { required: true }), img('image', 'Photo'), alt()],
  },
  {
    key: 'press', label: 'In the press', singular: 'article', help: 'Newspaper cuttings and TV coverage.', preview: '/stories', titleField: 'title', imageField: 'image',
    fields: [t('title', 'Title', { required: true }), t('outlet', 'Newspaper or channel', { required: true }), { key: 'date', label: 'Date', type: 'date' }, area('summary', 'Summary'), img('image', 'Photo of the article'), alt(), link('link', 'Link to the article')],
  },
  {
    key: 'team', label: 'Team', singular: 'person', help: 'Shown on the About page.', preview: '/about', titleField: 'name', imageField: 'photo',
    fields: [t('name', 'Name', { required: true }), t('role', 'Role'), area('bio', 'About them'), img('photo', 'Photo')],
  },
  {
    key: 'partners', label: 'Partners', singular: 'partner', help: 'Hospitals, trusts and companies who agreed to be named.', preview: '/about', titleField: 'name', imageField: 'logo',
    fields: [t('name', 'Name', { required: true }), img('logo', 'Logo'), link('link', 'Website')],
  },
  {
    key: 'faqs', label: 'Questions and answers', singular: 'question', help: 'Shown on the donate page.', preview: '/donate', titleField: 'question',
    fields: [t('question', 'Question', { required: true }), area('answer', 'Answer', { required: true })],
  },
  {
    key: 'documents', label: 'Reports and certificates', singular: 'document', help: '80G and 12AB certificates, yearly reports, accounts. Shown on the transparency page.', preview: '/transparency', titleField: 'title',
    fields: [t('title', 'Title', { required: true }), t('year', 'Year'), { key: 'file', label: 'File', type: 'file', required: true }],
  },
  {
    key: 'legal', label: 'Policy pages', singular: 'page', help: 'Privacy policy, refunds and terms.', preview: '/privacy', titleField: 'title',
    fields: [t('title', 'Title', { required: true }), rich('body', 'Text', { required: true })],
  },
]

/** Forms on the public site. Everything sent lands in Messages in the admin. */
const who: Field[] = [t('name', 'Name', { required: true }), t('phone', 'Phone', { required: true }), { key: 'email', label: 'Email', type: 'email' }]
export const forms: Record<string, { label: string; fields: Field[] }> = {
  contact: { label: 'Contact message', fields: [...who, t('subject', 'About'), area('message', 'Message', { required: true })] },
  celebrate: { label: 'Celebration request', fields: [...who, t('occasion', 'Occasion', { required: true }), { key: 'date', label: 'Date', type: 'date', required: true }, { key: 'plans', label: 'Would like to', type: 'lines' }, area('message', 'Anything else')] },
  volunteer: { label: 'Volunteer', fields: [...who, t('city', 'Area or city'), { key: 'interests', label: 'Wants to help with', type: 'lines' }, area('message', 'About them')] },
  blood: { label: 'Blood donor', fields: [...who, { key: 'group', label: 'Blood group', type: 'select', required: true, options: ['A+', 'A-', 'B+', 'B-', 'AB+', 'AB-', 'O+', 'O-'].map((v) => ({ value: v, label: v })) }, t('city', 'Area or city', { required: true }), { key: 'lastDonated', label: 'Last donated', type: 'date' }] },
  help: { label: 'Request for a child', fields: [...who, t('relation', 'Relation to the child', { required: true }), t('childName', "Child's name", { required: true }), { key: 'childAge', label: "Child's age in years", type: 'number', required: true }, t('condition', 'Illness', { required: true }), t('hospital', 'Hospital and doctor', { required: true }), { key: 'estimate', label: 'Treatment estimate in rupees', type: 'number' }, t('city', 'Town and district', { required: true }), area('message', 'Situation', { required: true })] },
  review: { label: 'Review', fields: [t('name', 'Name', { required: true }), t('role', 'Who they are'), { key: 'email', label: 'Email', type: 'email' }, area('text', 'Their words', { required: true })] },
}

export const findSingleton = (key: string) => singletons.find((s) => s.key === key)
export const findCollection = (key: string) => collections.find((c) => c.key === key)
