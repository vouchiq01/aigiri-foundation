import type { Query } from '../db.js'
import { collections, singletons } from './schema.js'
import { validate } from './fields.js'

/** Starting content, taken from aigirifoundation.org (December 2026). After the first run everything is edited in the admin. */
const I = (n: string) => `/images/${n}.webp`
const photo = (n: string, imageAlt: string) => ({ image: I(n), imageAlt })

export const seedSingletons: Record<string, unknown> = {
  site: {
    name: 'Aigiri Foundation', nameLocal: 'ಐಗಿರಿ ಸಂಸ್ಥೆ', tagline: 'Healing Lives, Healing Earth', logo: I('emblem'), logoFull: I('logo-full'),
    about: 'We raise funds for children whose families cannot pay for life-saving treatment, and work in healthcare, education, elder care, animal welfare and nature across Karnataka.',
    phone: '+91 86600 28048', whatsapp: '918660028048', email: 'aigirifoundation.org@gmail.com', address: 'Aigiri Foundation, Kengeri, Bengaluru, Karnataka 560060',
    mapUrl: 'https://www.google.com/maps/search/?api=1&query=Kengeri+Bengaluru+560060',
    instagram: 'https://www.instagram.com/aigiri_foundation/', youtube: '', facebook: '',
    noticeOn: true, noticeText: 'Chirasvi, a baby with SMA Type 1, needs treatment now.', noticeLinkLabel: 'Help her', noticeLink: '/missions/chirasvi',
    tickerOn: true, tickerLines: [
      { text: 'Your birthday can be a blessing for a child', href: '/celebrate' }, { text: 'Scan, pay, done: giving takes less than a minute', href: '/donate' },
      { text: 'Government hospitals need blood. Join our donor list', href: '/blood-donors' }, { text: 'Know a child who needs treatment? Tell us', href: '/ask-for-help' },
    ],
    missionButton: true, missionLabel: 'Help {name}', missionCard: true, missionTitle: 'Right now we are helping',
    missionPopup: true, popupAfter: 5, popupTitle: '{name} is waiting for a new day',
    permissionOn: true, permissionText: 'May we remember your choices on this device, such as a message you have closed, and show posts from Instagram, which sets its own cookies?',
    togetherOn: true, togetherTitle: 'What if everyone gave a little?', togetherText: 'No one has to do this alone. For some it is the price of a cup of tea, for others a day’s lunch. Put together, it can give {name} the chance to see a new day.',
    togetherAmounts: [{ value: 10 }, { value: 50 }, { value: 100 }, { value: 500 }], togetherPlace: 'Karnataka', togetherPopulation: 61_095_297,
    registrations: [
      { label: 'PAN', value: 'AAMTA5680J', note: '' },
      { label: '12AB (provisional registration)', value: 'AAMTA5680JE20261', note: 'Dated 19 August 2026. Valid for tax years 2026–27 to 2028–29.' },
      { label: '80G (provisional approval)', value: 'AAMTA5680JF20261', note: 'Dated 19 August 2026. Valid for tax years 2026–27 to 2028–29.' },
    ],
    seoTitle: 'Aigiri Foundation, Bengaluru: helping children get life-saving treatment',
    seoText: 'Aigiri Foundation raises funds for children who need critical medical treatment, and runs health camps, education, elder care, animal welfare and tree planting across Karnataka.',
    shareImage: I('hero-child'),
  },
  menu: {
    header: [
      { label: 'Missions', href: '/missions', sub: [{ label: 'Active missions', href: '/missions#active' }, { label: 'Successful missions', href: '/missions#successful' }, { label: 'Past missions', href: '/missions#past' }, { label: 'Ask for help for a child', href: '/ask-for-help' }] },
      { label: 'Our Seva', href: '/programmes', sub: [] }, { label: 'Celebrate', href: '/celebrate', sub: [] }, { label: 'About', href: '/about', sub: [] }, { label: 'Gallery', href: '/media', sub: [] }, { label: 'Stories', href: '/stories', sub: [] }, { label: 'Get involved', href: '/get-involved', sub: [] },
    ],
    donateLabel: 'Donate', donateLink: '/donate',
    footer: [
      { group: 'Missions', label: 'Active missions', href: '/missions#active' }, { group: 'Missions', label: 'Successful missions', href: '/missions#successful' }, { group: 'Missions', label: 'Past missions', href: '/missions#past' }, { group: 'Missions', label: 'Ask for help for a child', href: '/ask-for-help' },
      { group: 'Take part', label: 'Donate', href: '/donate' }, { group: 'Take part', label: 'Celebrate a special day', href: '/celebrate' }, { group: 'Take part', label: 'Become a blood donor', href: '/blood-donors' }, { group: 'Take part', label: 'Volunteer', href: '/get-involved' },
      { group: 'Foundation', label: 'About us', href: '/about' }, { group: 'Foundation', label: 'Our Seva', href: '/programmes' }, { group: 'Foundation', label: 'Transparency', href: '/transparency' }, { group: 'Foundation', label: 'Reviews', href: '/reviews' }, { group: 'Foundation', label: 'Contact', href: '/contact' },
    ],
    legal: [{ label: 'Privacy policy', href: '/privacy' }, { label: 'Refunds and cancellations', href: '/refunds' }],
  },
  theme: { leaf: '#12382b', marigold: '#f5a524', help: '#c8321f', ribbon: '#51318f', mist: '#eef4ea' },
  home: {
    heroTitle: 'No child should lose the chance to live because of money.',
    heroText: 'Aigiri Foundation stands beside families in Karnataka whose children need treatment they cannot pay for. We take one child at a time, and give that child everything we have.',
    heroImage: I('hero-child'), heroImageAlt: 'A smiling woman with her arm around a little girl in a pink dress, beside a cow in a dim shed',
    heroPhoneImage: '', heroPhoneImageAlt: '',
    heroPrimaryLabel: 'Help Chirasvi', heroPrimaryLink: '/missions/chirasvi', heroSecondaryLabel: 'See our Seva', heroSecondaryLink: '/programmes',
    sections: ['campaign', 'supporters', 'programmes', 'celebrate', 'founder', 'process', 'moments', 'social', 'events', 'reviews', 'news', 'press', 'ways', 'trust'].map((key) => ({ key, visible: key !== 'news' })),
    campaignTitle: 'One child at a time', campaignText: 'We run a single major campaign, so that no family has to compete for our attention. Right now, that child is Chirasvi.',
    programmesTitle: 'Healing goes further than a hospital', programmesText: 'Between campaigns we are in villages, classrooms, old-age homes, goshalas and fields.',
    supportersTitle: 'The hands behind every mission', supportersText: 'Every rupee is given by someone who chose to care. These are their names.',
    celebrateTitle: 'Make your day someone’s blessing', celebrateText: 'A birthday, an anniversary, the memory of someone you love. Mark it with a gift to a child, and carry their blessings with you all year.', celebrateLabel: 'Celebrate with us',
    celebrateImage: I('elder-felicitation'), celebrateImageAlt: 'Two elders in white seated beside a young woman holding a sapling and a certificate',
    founderQuote: 'If I cannot take away their pain, what can I do to make their journey a little easier?',
    founderText: 'In 2023, Rithiksha was diagnosed with breast cancer. While going through her own treatment she began to notice everyone else in the room: people fighting illness with no money left, children and elders with no one beside them.\n\nWhen life gave her a second chance, she chose not to live it for herself alone. That question became Aigiri Foundation.',
    founderName: 'Rithiksha', founderRole: 'Founder, Aigiri Foundation', founderImage: I('united-hospital'), founderImageAlt: 'A smiling woman in a yellow and blue saree holding a bouquet of white flowers at United Hospital', founderLinkLabel: 'Read the full story',
    processTitle: 'How we decide which child to help', processText: 'Every rupee is given in trust. Before a campaign begins, each request goes through the same checks.',
    processSteps: [
      { title: 'The child is under 18', text: 'We raise funds only for children, and only for critical or life-saving treatment.' },
      { title: 'Medical papers are checked', text: 'Records, the diagnosis and the hospital’s estimate have to be submitted and verified.' },
      { title: 'The family’s means are checked', text: 'Income, assets and ability to pay are assessed, so help goes to those who truly cannot afford it.' },
      { title: 'One campaign begins', text: 'We do not start another while it is active. That child gets all of our time.' },
    ],
    momentsTitle: 'Days we remember', momentsText: '',
    socialTitle: 'Straight from our phones', socialText: 'Videos and posts from the field, by our team and the people who stand with us.',
    reviewsTitle: 'What people say', reviewsText: '', eventsTitle: 'Come and join us', newsTitle: 'Latest news', pressTitle: 'In the press',
    waysTitle: 'You can help without giving money too',
    ways: [
      { title: 'Give blood', text: 'Government hospitals often call us for urgent blood. Tell us your group and area, and we will call when someone near you needs it.', linkLabel: 'Join the blood donor list', link: '/blood-donors' },
      { title: 'Give a day', text: 'Help at a health camp, teach a class, clean a goshala or carry a collection box.', linkLabel: 'Volunteer with us', link: '/get-involved' },
      { title: 'Share a child’s story', text: 'One message in your family group can reach the person who is able to help.', linkLabel: 'Share Chirasvi’s story', link: '/missions/chirasvi' },
      { title: 'Know a child who needs help?', text: 'If a family you know cannot pay for critical treatment, send us the details.', linkLabel: 'Ask for help', link: '/ask-for-help' },
    ],
    trustTitle: 'Registered and accountable', trustText: 'Aigiri Foundation is a charitable organisation with provisional registration under the Income Tax Act. Eligible donations may qualify for deduction under Section 80G.',
  },
  about: {
    title: 'It began with one question', intro: 'Aigiri Foundation is a non-profit organisation in Bengaluru, committed to saving lives, improving access to healthcare and supporting families in need.',
    image: I('women-gathering'), imageAlt: 'Five women in sarees smiling together at a community programme',
    storyTitle: 'Rithiksha’s story',
    story: 'I am Rithiksha, founder of Aigiri Foundation.\n\nIn 2023, my life took an unexpected turn when I was diagnosed with breast cancer. What followed was a journey that challenged me physically, emotionally and mentally. But while going through my own battle, I began to look beyond my personal experience, and noticed something much larger: the struggles of countless people around me.\n\nI saw people battling serious illnesses, facing financial difficulties, and struggling with the emotional, mental and physical weight of hardship. I saw elderly people and young children going through difficult situations without anyone beside them, not just for practical help, but sometimes simply for compassion, care and love.\n\nI realised I could never fully understand or take away another person’s pain. But I began asking myself a different question: **if I cannot take away their pain, what can I do to make their journey a little easier?**\n\nI began to believe that meaningful change doesn’t always have to start with something extraordinary. Sometimes it begins with awareness, education, compassion, and simply choosing to be there for someone who needs support.\n\nWhen life gave me a second chance, I didn’t want to live it only for myself. I wanted to stand beside people in vulnerable situations, to raise awareness, to support those in need, and to work towards a kinder, more compassionate world.\n\nAnd that is how Aigiri Foundation was born.',
    storyImage: I('calf-care'), storyImageAlt: 'Two women crouching to feed a young calf by hand',
    storyQuote: 'When we cannot change every person’s circumstances, we can still choose to make a difference in the lives we are able to reach.',
    vision: 'A healthier, more compassionate, educated, environmentally responsible and empowered society, where vulnerable people receive support, communities have access to opportunity, and people recognise their responsibility towards one another, animals and the environment.',
    mission: 'To serve communities through healthcare, education, social support, environmental protection, animal welfare and rural development, while building partnerships and mobilising resources to create meaningful and measurable impact.',
    focusTitle: 'Where we put our energy',
    focus: [
      { title: 'Life-saving treatment for children', text: 'Fundraising for critical cases such as bone marrow transplants, ECMO, lung transplants and advanced therapies for rare diseases like Spinal Muscular Atrophy.' },
      { title: 'Cancer awareness', text: 'Programmes in rural areas that promote early detection and timely treatment.' },
      { title: 'Free health camps', text: 'Medical check-ups for communities that do not have easy access to a hospital.' },
      { title: 'Blood donation', text: 'Camps, and help for government hospitals with urgent blood requirements.' },
    ],
    goalsTitle: 'Working towards the UN Sustainable Development Goals', goalsText: '',
    goals: [{ number: '3', title: 'Good health and well-being' }, { number: '4', title: 'Quality education' }, { number: '13', title: 'Climate action' }, { number: '15', title: 'Life on land' }],
  },
  pages: {
    programmesTitle: 'Our Seva', programmesIntro: 'Seva is service that asks for nothing back. We carry it into hospitals, classrooms, old-age homes, goshalas and forests, with one belief: healing begins with compassion.',
    programmesPhotos: [photo('tree-watering', 'People watering a new sapling from a clay pot'), photo('calf-hug', 'A man and a woman crouching with their arms around a brown calf'), photo('yoga-practice', 'A yoga session under a tree beside a painted wall')],
    campaignsTitle: 'Every mission has a name', campaignsPhotos: [photo('campaign-volunteers', 'Young volunteers in white T-shirts holding donation boxes on a street'), photo('street-collection', 'Volunteers with a donation box outside a clothes stall')],
    activeTitle: 'Active missions', activeText: 'The child we are fighting for right now.',
    successTitle: 'Successful missions', successText: 'Children whose treatment was fully funded, because people like you stepped in.', successEmpty: 'The first name in this space will be the best day of our lives. Help us get there.',
    pastTitle: 'Past missions', pastText: 'Campaigns that have closed. We stood with these families, and so did everyone who gave.',
    campaignsIntro: 'Each of these children needed treatment far beyond what their family could pay. We take up one major campaign at a time, after checking the medical papers and the family’s situation.',
    storiesTitle: 'Stories', storiesIntro: 'News from the field, events you can join, and what the papers wrote.',
    storiesPhotos: [photo('tree-drive', 'A group holding a banner on a village road during a plantation drive'), photo('tree-planting', 'Five people planting a sapling in red soil')],
    mediaTitle: 'Photos and videos', mediaIntro: 'From villages, classrooms, goshalas and streets across Karnataka.',
    mediaPhotos: [photo('shibira-group', 'Women and children gathered around a rangoli in a courtyard'), photo('animal-child', 'A woman smiling at a girl while both hold animal welfare posters'), photo('calf-care', 'Two women feeding a young calf by hand')],
    involvedTitle: 'Get involved', involvedIntro: 'Time, blood, skills or a shared message: every kind of help reaches someone.',
    involvedPhotos: [photo('goshala-team', 'Volunteers lined up outside a building after cleaning a goshala'), photo('tree-team', 'Volunteers standing on grass under young trees')],
    contactTitle: 'Talk to us', contactIntro: 'WhatsApp is the fastest way to reach us.',
    contactPhotos: [photo('volunteers-tshirt', 'Two women in black Aigiri T-shirts')],
    reviewsTitle: 'What people say', reviewsIntro: 'Have you volunteered with us, donated, or been helped? Tell others in your own words.',
    reviewsPhotos: [photo('shibira-women', 'A large group of women in colourful sarees in a courtyard')],
    helpTitle: 'Ask for help for a child', helpIntro: 'If your child, or a child you know, needs critical treatment the family cannot afford, tell us here. Please read these points first.',
    helpPhotos: [photo('campaign-women', 'Three women holding donation boxes under a decorated tent')],
    helpRules: [
      { title: 'Children under 18 only', text: 'We cannot take fundraising requests for adults, or for anything other than medical treatment.' },
      { title: 'Critical treatment only', text: 'Serious conditions and life-saving care.' },
      { title: 'Papers will be needed', text: 'Medical records, the hospital’s estimate and the family’s financial details have to be verified.' },
      { title: 'One campaign at a time', text: 'We cannot start a new major campaign while another is active, and sending a request does not guarantee support. Every case is considered on its own.' },
    ],
    bloodTitle: 'Become a blood donor', bloodIntro: 'We help government hospitals meet urgent blood requirements. Leave your blood group and area, and we will call you only when someone nearby needs it.',
    bloodPhotos: [photo('blood-camp-volunteers', 'Medical students and volunteers holding saplings at a blood donation camp')],
    volunteerTitle: 'Volunteer with us', volunteerIntro: 'Tell us a little about yourself and we will get in touch before the next activity.',
  },
  celebrate: {
    title: 'Make your day someone’s blessing', intro: 'Cakes are finished by evening. A gift to a child in need stays with you far longer. Give on your special day, in your name or in the name of someone you love, and take their blessings home.',
    photos: [photo('students-tree', 'Dozens of students sitting together under a large tree'), photo('goshala-feeding', 'A volunteer feeding a calf under a tin roof'), photo('elder-blessing', 'An elder being honoured with a traditional turban at a ceremony')],
    occasionsTitle: 'What are you celebrating?',
    occasions: [
      { name: 'Birthday', title: 'A birthday', text: 'Yours, your child’s or a friend’s. Begin the new year of life by giving.', ask: 'Whose birthday is it?', thanks: 'Happy birthday! May this year be as kind to you as you have been today.', wish: 'Happy birthday, {name}!' },
      { name: 'Wedding anniversary', title: 'A wedding anniversary', text: 'Mark the years together with a gift that keeps another family together.', ask: 'Whose anniversary is it?', thanks: 'Happy anniversary! May your home always be full.', wish: 'Happy wedding anniversary, {name}!' },
      { name: 'In loving memory', title: 'In loving memory', text: 'On a remembrance day, let their kindness reach one more person.', ask: 'Who are you remembering?', thanks: 'Their name now stands beside a kind act. Thank you.', wish: 'In loving memory of {name}.' },
      { name: 'New beginning', title: 'A new beginning', text: 'A new baby, a new home, a first salary or an exam passed.', ask: 'What is the good news?', thanks: 'Congratulations! May it grow and flourish.', wish: 'Congratulations! {name}.' },
    ],
    ideasTitle: 'Ways to spend the day with us', ideasText: 'Giving online takes a minute. If you would like to be there yourself, choose a kind of seva and we will plan it with you.',
    ideas: [
      { title: 'With elders', text: 'Sit with them, share a meal and take their blessings.', ...photo('elder-felicitation', 'Two elders in white seated beside a young woman holding a sapling and a certificate') },
      { title: 'At a goshala', text: 'Feed and care for the cows with your family.', ...photo('goshala-family', 'A family group standing in a cow shelter') },
      { title: 'With school children', text: 'Bring kits or learning materials to a government school.', ...photo('students-tree', 'Dozens of students sitting together under a large tree') },
      { title: 'Plant a tree', text: 'One sapling in your name, growing a little every birthday.', ...photo('tree-planting', 'Five people planting a sapling in red soil') },
    ],
    wishesTitle: 'Celebrated with us', visitTitle: 'Plan your day with us', visitText: 'Tell us the date and what you have in mind. We will call you to work out what is possible.',
  },
  donate: {
    title: 'Give a child a chance', intro: 'Your donation goes to treatment for children and to our work in health, education, animal welfare and nature.',
    image: I('campaign-volunteers'), imageAlt: 'A group of young volunteers in white T-shirts holding up donation boxes on a street',
    amounts: [{ value: 500, note: '' }, { value: 1000, note: '' }, { value: 2000, note: '' }, { value: 5000, note: '' }],
    // Read from the official QR code published on aigirifoundation.org (payee: AIGIRI FOUNDATION, Bengaluru).
    upiId: 'MAB.037349031260089@AXISBANK', upiName: 'AIGIRI FOUNDATION',
    bankName: '', accountName: '', accountNumber: '', ifsc: '',
    taxNote: 'Aigiri Foundation has provisional approval under Section 80G of the Income Tax Act. Eligible donations may qualify for a deduction, subject to the conditions and limits of the Act. Please give accurate details, including your PAN, and keep your receipt.',
    refundNote: 'Donations cannot be refunded or cancelled once received.', foreignNote: 'Donating from outside India? Please message us first, so we can tell you what the law allows.', showDonors: true,
    topTitle: 'Wall of kindness', topText: 'Confirmed gifts, with the names of those who agreed to be named.', topEmpty: 'The wall is waiting for its first name. It could be yours.',
  },
}

type Seed = { slug: string; published?: boolean; data: Record<string, unknown> }
const pic = (slug: string, category: string, caption: string, imageAlt: string, featured = false): Seed => ({ slug, data: { image: I(slug), caption, imageAlt, category, featured } })

export const seedEntries: Record<string, Seed[]> = {
  campaigns: [
    { slug: 'chirasvi', data: {
      name: 'Chirasvi', headline: 'Chirasvi needs treatment for SMA Type 1', status: 'active',
      summary: 'Chirasvi is a baby girl with Spinal Muscular Atrophy Type 1, a rare genetic condition that weakens the muscles a child needs to move, swallow and breathe. Her treatment costs around ₹11 crore.',
      age: '4 months (December 2026)', condition: 'Spinal Muscular Atrophy, Type 1', treatment: 'Specialised SMA treatment', place: 'Karnataka',
      image: I('chirasvi'), imageAlt: 'Baby Chirasvi, in a white cap, smiling in the arms of a woman in a blue sweater', videos: [{ url: 'https://www.youtube.com/watch?v=mUQEdfy5_Mk', title: 'A street collection for little Chirasvi', cover: '' }, { url: 'https://www.instagram.com/reel/DhX0EcSuSVV/', title: 'Chirasvi’s story, told by the foundation', cover: '' }], goal: 110000000, raisedBase: null, raisedAsOf: '',
      story: 'Spinal Muscular Atrophy (SMA) is a rare genetic disease. In Type 1, the most serious form, a baby’s muscles grow weaker from the first months of life. Treatment works best when it is given early.\n\nThe treatment Chirasvi needs costs around **₹11 crore**. No ordinary family can find that amount alone.\n\nWe met Chirasvi’s family in November 2026 and began the #SaveChirasvi campaign. Since then people across Karnataka have come forward: neighbours, students, shopkeepers and Kannada creators who collected on the streets and brought the money to us.\n\nIf you can give, please give. If you cannot, share her story with one person who might.',
      updates: [{ date: '2026-11-24', title: 'The #SaveChirasvi campaign begins', text: 'We visited the family and shared the first part of Chirasvi’s story.', image: '' }], documents: [] } },
    { slug: 'mokshagna', data: {
      name: 'Mokshagna', headline: 'Standing with Baby Mokshagna', status: 'past',
      summary: 'Mokshagna was diagnosed with SMA Type 1 as a baby. His treatment, a Zolgensma injection, costs around ₹9 crore. Our volunteers went from street to street to collect for him.',
      age: '5 months (April 2026)', condition: 'Spinal Muscular Atrophy, Type 1', treatment: 'Zolgensma gene therapy', place: 'Karnataka',
      image: I('bidar-team'), imageAlt: 'A row of volunteers standing outside an office in Bidar with a donation box', goal: 90000000, raisedBase: 18000000, raisedAsOf: '2026-05-09',
      story: 'Baby Mokshagna was diagnosed with Spinal Muscular Atrophy Type 1. The treatment that could help him, Zolgensma, costs around **₹9 crore**.\n\nOur volunteers spent days in Bidar and Bengaluru with collection boxes, stopping at markets, offices and temples. By 9 May 2026, on the eleventh day in Bidar, the total raised for his treatment had reached **₹1 crore 80 lakh**.\n\nThank you to everyone who stopped, listened and gave.',
      updates: [{ date: '2026-05-09', title: 'Last day in Bidar', text: 'Day 11. The total raised for Mokshagna’s treatment stands at ₹1 crore 80 lakh.', image: '' }], documents: [] } },
  ],
  programmes: [
    { slug: 'fundraising-for-children', data: { title: 'Treatment for children', summary: 'Turning collective compassion into life-saving support for children who need it most.', ...photo('campaign-volunteers', 'Young volunteers in white T-shirts holding donation boxes on a street'),
      focus: 'Helping children under 18 get critical treatment their families cannot afford.',
      body: 'We support children from financially disadvantaged families who need highly specialised and expensive treatment that is not readily available through government hospitals.\n\nTo make sure help reaches those who genuinely need it, every request goes through medical, financial and document checks. We take up only one major campaign at a time.',
      initiatives: ['Bone marrow transplants', 'ECMO', 'Lung transplants', 'Advanced therapies for rare diseases such as Spinal Muscular Atrophy (SMA)'], quote: 'Financial limitations should never stand in the way of a child’s chance to live.',
      photos: [photo('street-collection', 'Volunteers with a donation box outside a clothes stall'), photo('campaign-vidhana-soudha', 'A volunteer holding a donation box in front of Vidhana Soudha'), photo('campaign-women', 'Three women holding donation boxes under a decorated tent')], ctaLabel: 'See our missions', ctaLink: '/missions' } },
    { slug: 'healthcare', data: { title: 'Healthcare and medical support', summary: 'Health camps, medical awareness and support for urgent treatment.', ...photo('cpr-training', 'A nurse guiding a young man as he practises CPR on a training dummy'),
      focus: 'Making healthcare and health information more accessible to rural and underserved communities.',
      body: 'Our objective is not only to help when illness occurs, but to promote prevention, early awareness, healthy habits and timely access to care.\n\nAll medical programmes are run with qualified healthcare professionals.',
      initiatives: ['Rural health camps and free screenings', 'Cancer awareness and early detection', 'HIV/AIDS awareness, prevention and reducing stigma', 'Health, hygiene and nutrition awareness', 'Hygiene kits for rural communities and government school students', 'Medical assistance for deserving families', 'Referrals to the right medical services', 'Menstrual hygiene awareness'], quote: '',
      photos: [photo('cpr-practice', 'A nurse teaching a woman CPR on a training dummy'), photo('cancer-bus', 'Two women beside a cancer awareness bus in a village'), photo('hospital-visit', 'Visitors speaking with a patient in a hospital room')], ctaLabel: 'Donate', ctaLink: '/donate' } },
    { slug: 'health-and-blood-camps', data: { title: 'Health and blood donation camps', summary: 'Bringing check-ups, medical guidance and blood donation to villages.', ...photo('blood-camp', 'Organisers and guests on stage at a blood donation camp'),
      focus: 'Bringing essential healthcare closer to communities that do not have easy access to it.',
      body: 'Our free health camps give villagers basic check-ups, medical consultations and guidance on regular health monitoring.\n\nPeople learn the early warning signs of cancer and heart attacks, and why it matters to see a doctor in time. Chest discomfort, shortness of breath, sweating, nausea, or pain spreading to the arm, shoulder, back, neck or jaw should never be ignored.\n\nAlongside, the blood donation camp helps keep blood available for surgeries, treatment and emergencies.',
      initiatives: ['Basic health check-ups', 'Consultations with doctors', 'Awareness of cancer and heart attack warning signs', 'Voluntary blood donation', 'Guidance on nutrition, hygiene and avoiding tobacco'], quote: '',
      photos: [photo('blood-camp-volunteers', 'Medical students and volunteers holding saplings at a blood donation camp'), photo('health-camp-thanks', 'Two women presenting a book to a man at a health camp'), photo('village-camp', 'A large group photo on stage after a village camp')], ctaLabel: 'Become a blood donor', ctaLink: '/blood-donors' } },
    { slug: 'education', data: { title: 'Education and child development', summary: 'Supporting students through knowledge, life skills, values and personal development.', ...photo('school-session', 'Two women in sarees speaking to a classroom of girls in uniform'),
      focus: 'Helping children grow with knowledge, good health and strong values.',
      body: 'We visit schools to talk with students about health, hygiene and life skills, and bring hygiene kits and learning materials to government schools.\n\nDuring the summer holidays our shibiras give children a place to learn, reflect and grow together.',
      initiatives: ['Health education for children and adolescents', 'Hygiene kits and educational material for government school students', 'Awareness of menstrual and personal hygiene', 'Life skills, values and personal development', 'Summer shibiras'], quote: 'True education is not only about gaining knowledge, but also about learning to care, serve, and give back to society.',
      photos: [photo('students-tree', 'Dozens of students sitting together under a large tree'), photo('school-class', 'Students in uniform listening in a classroom')], ctaLabel: 'Volunteer to teach', ctaLink: '/get-involved' } },
    { slug: 'elder-care', data: { title: 'Elderly and vulnerable people', summary: 'Practical, compassionate support so that no one is left alone.', ...photo('elder-felicitation', 'Two elders in white seated beside a young woman holding a sapling and a certificate'),
      focus: 'Supporting dignity, care and basic well-being.',
      body: 'Many elderly and vulnerable people need more than financial help. We work with communities and institutions to offer practical support, and company.',
      initiatives: ['Assistance to old-age homes', 'Food and essential needs', 'Medical assistance', 'Distribution of basic necessities', 'Volunteer visits', 'Emotional and social support'], quote: '',
      photos: [photo('elder-blessing', 'An elder being honoured with a traditional turban at a ceremony')], ctaLabel: 'Visit with us', ctaLink: '/get-involved' } },
    { slug: 'yoga-and-gita', data: { title: 'Yoga and Bhagavad Gita shibiras', summary: 'Summer camps focused on values, discipline, character and calm.', ...photo('yoga-students', 'Rows of students stretching on yoga mats in a stone courtyard'),
      focus: 'A healthy body, a peaceful mind and a strong character.',
      body: '## Bhagavad Gita shibira\n\nThe Gita teaches us to face challenges with courage, stay focused on our responsibilities and keep a balanced mind. Meeting these ideas early helps children build honesty, humility and inner strength.\n\n## Yoga shibira\n\nParticipants learn basic yoga, breathing, stretching and relaxation under proper guidance. Regular practice builds concentration, flexibility and calm.\n\nInstead of spending the whole vacation on screens, students get to learn, reflect and grow.',
      initiatives: [], quote: '',
      photos: [photo('gita-shibira', 'Women and children seated in a hall during a Gita session'), photo('yoga-practice', 'A yoga session under a tree beside a painted wall'), photo('shibira-group', 'Women and children gathered around a rangoli in a courtyard')], ctaLabel: 'Ask about the next shibira', ctaLink: '/contact' } },
    { slug: 'animal-welfare', data: { title: 'Animal welfare', summary: 'Cow adoption, goshala seva, and a voice for animals.', ...photo('calf-hug', 'A man and a woman crouching with their arms around a brown calf'),
      focus: 'Protecting living beings and teaching compassion towards them.',
      body: 'Animals cannot speak for themselves when they face cruelty or neglect. Through peaceful protests and awareness campaigns we ask people to look at animals with kindness and respect.\n\n## Cow adoption and goshala seva\n\nWe bring young people to goshalas to clean, feed and care for cows. It teaches hygiene, teamwork and serving without expecting anything in return.',
      initiatives: ['Cow adoption', 'Goshala cleaning with students', 'Peaceful awareness campaigns'], quote: '',
      photos: [photo('goshala-cleaning', 'A woman cleaning the floor of a cow shed'), photo('goshala-team', 'Volunteers lined up outside a building after cleaning a goshala'), photo('animal-voice', 'A woman and a girl holding animal welfare posters'), photo('cow-rest', 'A woman stroking a resting calf')], ctaLabel: 'Join a goshala day', ctaLink: '/get-involved' } },
    { slug: 'environment', data: { title: 'Protecting nature', summary: 'Planting trees, and looking after them until they stand on their own.', ...photo('tree-planting', 'Five people planting a sapling in red soil'),
      focus: 'Building a greener, healthier environment together.',
      body: 'Planting a tree takes only a few minutes, but its benefits can last for generations: cleaner air, shade, healthier soil and a home for other life.\n\nOur drives are not just about planting saplings. They are about nurturing them, and teaching children responsibility, teamwork and respect for nature.',
      initiatives: ['Tree plantation drives', 'Caring for saplings after planting', 'Activities with students'], quote: '',
      photos: [photo('tree-watering', 'People watering a new sapling from a clay pot'), photo('tree-drive', 'A group holding a banner on a village road during a plantation drive'), photo('tree-team', 'Volunteers standing on grass under young trees')], ctaLabel: 'Plant with us', ctaLink: '/get-involved' } },
  ],
  gallery: [
    pic('students-tree', 'children', 'Shibira under the big tree', 'Dozens of students sitting together under a large tree', true),
    pic('calf-care', 'animals', 'A quiet morning at the goshala', 'Two women feeding a young calf by hand', true),
    pic('campaign-volunteers', 'health', 'Collecting for a child’s treatment', 'Young volunteers holding donation boxes on a street', true),
    pic('tree-watering', 'earth', 'The first drink of water', 'People watering a new sapling from a clay pot', true),
    pic('yoga-students', 'values', 'Yoga camp', 'Rows of students stretching on yoga mats', true),
    pic('cpr-practice', 'health', 'Learning CPR', 'A nurse teaching a woman CPR on a training dummy', true),
    pic('animal-child', 'animals', 'Speaking up for animals', 'A woman smiling at a girl while both hold animal welfare posters', true),
    pic('shibira-group', 'values', 'Shibira gathering', 'Women and children gathered around a rangoli in a courtyard', true),
    pic('goshala-children', 'animals', 'Meeting the cows', 'A woman and a small girl in a cow shed'),
    pic('school-class', 'children', 'In the classroom', 'Students in uniform listening to two speakers'),
    pic('cow-embrace', 'animals', 'Trust', 'A cow resting its head on a woman’s shoulder'),
    pic('goshala-seva', 'animals', 'Goshala seva', 'Two women sweeping the ground outside a goshala'),
    pic('goshala-family', 'animals', 'Families at the goshala', 'A family group standing in a cow shelter'),
    pic('goshala-feeding', 'animals', 'Feeding time', 'A volunteer feeding a calf under a tin roof'),
    pic('blood-camp-volunteers', 'health', 'Blood donation camp', 'Medical students and volunteers holding saplings'),
    pic('cancer-bus', 'health', 'Cancer awareness in the village', 'Two women beside a cancer awareness bus'),
    pic('village-camp', 'community', 'After a village camp', 'A large group photo on a green stage'),
    pic('lamp-lighting', 'community', 'Lighting the lamp', 'Guests lighting a ceremonial lamp on stage'),
    pic('village-meeting', 'community', 'Meeting the community', 'A line of people outside a building at night'),
    pic('street-collection', 'health', 'Every box counts', 'Volunteers with a donation box outside a clothes stall'),
    pic('shibira-women', 'community', 'Together', 'A large group of women in colourful sarees in a courtyard'),
    pic('shibira-team', 'values', 'The shibira team', 'Teachers and children in front of a stone arch'),
    pic('yoga-day', 'values', 'International Yoga Day', 'Two women under a Yoga Day banner'),
    pic('tree-drive', 'earth', 'Plantation drive', 'A group holding a banner on a village road'),
    pic('tree-team', 'earth', 'After planting', 'Volunteers on grass under young trees'),
    pic('elder-blessing', 'community', 'Honouring our elders', 'An elder being honoured at a ceremony'),
    pic('women-gathering', 'community', 'Community programme', 'Five women in sarees smiling together'),
    pic('volunteers-tshirt', 'community', 'Team Aigiri', 'Two women in black Aigiri T-shirts'),
  ],
  videos: [
    { slug: 'street-collection-for-chirasvi', data: { title: 'A street collection for little Chirasvi', url: 'https://www.youtube.com/watch?v=mUQEdfy5_Mk', credit: 'Princess_Makeover', featured: true } },
    { slug: 'bringing-funds-for-chirasvi', data: { title: 'By train to Bengaluru, to bring funds for Chirasvi', url: 'https://www.youtube.com/watch?v=ph_5oQ-Krh8', credit: 'Shiva gowda mohan', featured: true } },
  ],
  news: [
    { slug: 'save-chirasvi-begins', data: { title: 'The campaign for Chirasvi begins', date: '2026-11-24', summary: 'We met Chirasvi’s family and shared the first part of her story. She has SMA Type 1, and her treatment costs around ₹11 crore.', ...photo('chirasvi-visit', 'Two women sitting on the floor of a home, talking closely'),
      body: 'On 24 November 2026 we shared the first part of Chirasvi’s story.\n\nShe is a baby with Spinal Muscular Atrophy Type 1, and her treatment costs around ₹11 crore. After visiting the family, we made her our one active campaign.\n\nIn the weeks since, people across Karnataka have collected on streets, in shops and online.\n\n[Read about Chirasvi and help](/missions/chirasvi)' } },
  ],
  press: [{ slug: 'kannada-prabha-tree-planting', data: { title: 'Trees planted at Gowdahalli for World Environment Day', outlet: 'Kannada Prabha', date: '', summary: 'Aigiri and Samarasya Trust planted saplings with Kadgal Resort in the grounds of the Muneshwara Swamy temple at Gowdahalli, Kanakapura.', ...photo('press-kannadaprabha', 'Kannada newspaper article with a photo of people planting a sapling'), link: '' } }],
  team: [{ slug: 'rithiksha', data: { name: 'Rithiksha', role: 'Founder', bio: 'A breast cancer survivor who turned her second chance into a foundation.', photo: '' } }],
  faqs: [
    { slug: 'how-chosen', data: { question: 'How do you choose which child to help?', answer: 'We consider children under 18 who need critical treatment. Medical records, the hospital’s estimate and the family’s financial situation are checked before we decide. We run one major campaign at a time.' } },
    { slug: 'tax-benefit', data: { question: 'Will I get a tax benefit?', answer: 'Aigiri Foundation has provisional 80G approval (AAMTA5680JF20261), valid for tax years 2026–27 to 2028–29. Eligible donations may qualify for a deduction, subject to the Income Tax Act. Please ask your tax advisor about your own case.' } },
    { slug: 'pan', data: { question: 'Why do you ask for my PAN?', answer: 'Only if you want an 80G receipt. The law asks us to report the donor’s PAN for those donations. It is stored encrypted and never shown on the website.' } },
    { slug: 'refund', data: { question: 'Can I get a refund?', answer: 'No. Once a donation is received for a cause, it cannot be refunded or cancelled. Please check the amount before you pay.' } },
  ],
  legal: [
    { slug: 'privacy', data: { title: 'Privacy policy', body: `Aigiri Foundation collects personal information only when you choose to give it: when you donate, send us a form, volunteer or join the blood donor list.

## What we collect

- Your name, phone number, email and address
- Donation details, and your PAN if you ask for an 80G receipt
- What you write to us, including details of a child who needs help

General browsing of this website is anonymous. We do not see or store your card, UPI PIN or bank password.

## How we use it

- To keep an accurate record of donations and send receipts
- To reply to you and contact you about what you asked for
- To check requests for medical help
- To call blood donors when there is a need

Your information is kept confidential and is used only by authorised people at the foundation. We do not sell, rent or lend it to anyone.

## Payments

Payments are made through UPI, your bank or a recognised payment gateway over a secure connection.

## Cookies and other websites

This website does not use advertising cookies. With your permission, we remember on your own device which messages you have closed, so that they do not come back, and show posts from Instagram, which sets its own cookies. If you say no, only that answer is kept. You can change it at any time under "Cookie choices" at the bottom of every page.

YouTube is contacted only when you press play, and may then set its own cookies. Links may lead to other websites. Their own privacy policies apply there.

## Asking us to delete your information

Write to us and we will delete information you have given within two working days, except donation records we must keep by law.

## Contact

Questions about this policy: aigirifoundation.org@gmail.com` } },
    { slug: 'refunds', data: { title: 'Refunds and cancellations', body: `- Donations made through this website cannot be refunded or cancelled.
- No cash refunds will be issued.
- Support given in kind is passed on to the communities and individuals most in need.
- Donations are used for children’s treatment, healthcare, education, community development and related welfare work.

If you think a payment was made by mistake, please write to aigirifoundation.org@gmail.com with the payment reference.` } },
  ],
}

export async function seedIfEmpty(q: Query) {
  const [{ n }] = await q<{ n: number }>('select count(*)::int as n from singletons')
  if (n > 0) return false
  for (const s of singletons) {
    const v = validate(s.fields, seedSingletons[s.key])
    if (!v.ok) throw new Error(`seed ${s.key}: ${JSON.stringify(v.errors)}`)
    await q('insert into singletons (key, data) values ($1,$2)', [s.key, JSON.stringify(v.data)])
  }
  const photos = new Map<string, string>()
  const collect = (d: any) => { if (d?.image) photos.set(d.image, d.imageAlt || photos.get(d.image) || '') }
  for (const c of collections) {
    for (const [i, e] of (seedEntries[c.key] ?? []).entries()) {
      const v = validate(c.fields, e.data)
      if (!v.ok) throw new Error(`seed ${c.key}/${e.slug}: ${JSON.stringify(v.errors)}`)
      await q('insert into entries (collection, slug, data, position, published) values ($1,$2,$3,$4,$5)', [c.key, e.slug, JSON.stringify(v.data), i, e.published ?? true])
      collect(v.data); v.data.photos?.forEach(collect)
    }
  }
  for (const [url, a] of photos) await q('insert into media (url, alt) values ($1,$2) on conflict do nothing', [url, a])
  return true
}
