// Initial content. IMPORTANT: no price is defined here on purpose.
// Every tariff must be entered by the administrator; until then the site shows "Prix à confirmer".
// Texts are provisional and editable from the admin dashboard.

const T = (fr, ar, dar, en) => JSON.stringify({ fr, ar, dar, en });

const CATEGORIES = [
  ['decoration', 'flower',
    T('Décoration et mise en scène', 'الديكور والتنسيق', 'الديكور والتزيين', 'Decoration & styling'),
    T('Salles, tables, buffets, arches de ballons, fleurs et accessoires, selon votre thème et vos couleurs.',
      'تزيين القاعات والطاولات والبوفيهات وأقواس البالونات والزهور والإكسسوارات حسب موضوعك وألوانك.',
      'نزوّقو ليك الصالة، الطّبالي، البوفي، البالونات، الورد والإكسسوارات على حساب الثيم والألوان اللي بغيتي.',
      'Venues, tables, buffets, balloon arches, flowers and accessories in your theme and colours.')],
  ['buffet', 'tray',
    T('Buffet et catering', 'البوفيه والضيافة', 'البوفي والماكلة', 'Buffet & catering'),
    T('Préparations salées, pièces apéritives, boissons et présentation soignée, adaptées au nombre d’invités.',
      'مأكولات مالحة ومقبلات ومشروبات مع تقديم أنيق يتناسب مع عدد الضيوف.',
      'الماكلة المالحة، المقبلات، المشروبات وتقديم زوين على حساب عدد الضيوف.',
      'Savoury bites, appetisers, drinks and elegant presentation, sized to your guest list.')],
  ['patisserie', 'cake',
    T('Pâtisserie et Cake Design', 'الحلويات وتصميم الكعك', 'الحلويات والكيك', 'Pastry & cake design'),
    T('Gâteaux personnalisés, sablés décorés, cupcakes, cookies et sweet tables.',
      'كعكات مخصصة وبسكويت مزيّن وكب كيك وكوكيز وطاولات حلويات.',
      'كيك على ذوقك، فقاص وغريبة مزوّقين، كب كيك، كوكيز وطبلة ديال الحلويات.',
      'Custom cakes, decorated shortbread, cupcakes, cookies and sweet tables.')],
  ['cadeaux', 'gift',
    T('Cadeaux et personnalisation', 'الهدايا والتخصيص', 'الهدايا والتخصيص', 'Gifts & personalisation'),
    T('Dragées, chmieat, petites bougies, boîtes et étiquettes personnalisées pour vos invités.',
      'ملبس وشمعات صغيرة وعلب وملصقات مخصصة لضيوفك.',
      'الدراجي، الشميعات، الشمع الصغير، العلب والإتيكيتات بسمياتكم.',
      'Sugared almonds, chmieat, little candles, boxes and personalised tags for your guests.')],
  ['beaute', 'brush',
    T('Beauté', 'التجميل', 'الزين والتجميل', 'Beauty'),
    T('Maquillage, coiffure et mise en beauté pour le jour J, avec nos partenaires.',
      'المكياج وتصفيف الشعر والتجميل ليوم المناسبة مع شركائنا.',
      'الماكياج، الحفافة والتزيين ديال نهار الحفلة مع الشركاء ديالنا.',
      'Make-up, hair styling and beauty for the big day, with our partners.')],
  ['coordination', 'calendar',
    T('Coordination événementielle', 'تنسيق المناسبات', 'التنظيم والتنسيق', 'Event coordination'),
    T('Organisation, planification, coordination des prestataires, installation, photo, vidéo et accompagnement le jour J.',
      'التنظيم والتخطيط وتنسيق مقدمي الخدمات والتركيب والتصوير ومرافقتك يوم المناسبة.',
      'التنظيم، التخطيط، التنسيق مع المتعاملين، التركيب، التصاور، الفيديو والمرافقة نهار الحفلة.',
      'Organisation, planning, vendor coordination, set-up, photo, video and on-the-day support.')],
];

const U = {
  piece: T('pièce', 'قطعة', 'حبة', 'piece'),
  table: T('table', 'طاولة', 'طبلة', 'table'),
  box: T('boîte', 'علبة', 'علبة', 'box'),
  guest: T('invité', 'ضيف', 'ضيف', 'guest'),
  event: T('événement', 'مناسبة', 'حفلة', 'event'),
  person: T('personne', 'شخص', 'واحد', 'person'),
};

// [slug, category, pricing_mode, family, level, provider, preview, unit, min_qty, default_qty, name, description]
const SERVICES = [
  // A. Décoration
  ['deco-espace-signature', 'decoration', 'fixed', 'deco-espace', 2, 'maison', '', U.event, 1, 1,
    T('Décoration de salle ou d’espace privé — Signature', 'تزيين قاعة أو فضاء خاص — سيغنتشر', 'ديكور الصالة ولا الدار — سينياتور', 'Venue or private space decoration — Signature'),
    T('Mise en scène complète de l’espace selon votre thème : fond, coin photo, tables et détails.', 'تنسيق كامل للفضاء حسب موضوعك: خلفية وركن للصور وطاولات وتفاصيل.', 'ديكور كامل للبلاصة على حساب الثيم: الخلفية، كوان التصاور، الطّبالي والتفاصيل.', 'Full styling of the space to your theme: backdrop, photo corner, tables and details.')],
  ['deco-espace-essentiel', 'decoration', 'fixed', 'deco-espace', 1, 'maison', '', U.event, 1, 1,
    T('Décoration d’espace — Essentielle', 'تزيين الفضاء — أساسي', 'ديكور البلاصة — بسيط', 'Space decoration — Essential'),
    T('Une décoration plus légère qui garde l’harmonie : fond décoré et quelques touches clés.', 'تزيين أخف مع الحفاظ على الانسجام: خلفية مزينة وبعض اللمسات الأساسية.', 'ديكور خفيف ولكن متناسق: خلفية مزوّقة وشي لمسات مهمة.', 'A lighter set-up that keeps the harmony: decorated backdrop and key touches.')],
  ['deco-tables', 'decoration', 'per_unit', 'deco-tables', 2, 'maison', '', U.table, 1, 4,
    T('Décoration de tables', 'تزيين الطاولات', 'تزيين الطّبالي', 'Table decoration'),
    T('Centre de table, chemin, serviettes et petits détails coordonnés, par table.', 'زينة وسط الطاولة ومفارش ومناديل وتفاصيل منسقة، لكل طاولة.', 'الزينة ديال الوسط، المفارش، الكلينكس والتفاصيل، لكل طبلة.', 'Centrepiece, runner, napkins and coordinated details, per table.')],
  ['deco-buffet', 'decoration', 'fixed', 'deco-buffet', 2, 'maison', '', U.event, 1, 1,
    T('Décoration de buffet', 'تزيين البوفيه', 'تزيين البوفي', 'Buffet styling'),
    T('Habillage et présentation du buffet : présentoirs, hauteurs, fleurs et étiquettes.', 'تجهيز وتقديم البوفيه: حوامل ومستويات وزهور وملصقات.', 'تزيين البوفي: الصّواني، الطّبقات، الورد والإتيكيتات.', 'Buffet dressing: stands, heights, flowers and labels.')],
  ['arche-ballons', 'decoration', 'fixed', 'ballons', 2, 'maison', '', U.event, 1, 1,
    T('Arche de ballons organique', 'قوس بالونات', 'قوس ديال البالونات', 'Organic balloon arch'),
    T('Arche généreuse aux couleurs de votre événement.', 'قوس بالونات بألوان مناسبتك.', 'قوس كبير ديال البالونات بالألوان ديال الحفلة.', 'A generous arch in your event colours.')],
  ['guirlande-ballons', 'decoration', 'fixed', 'ballons', 1, 'maison', '', U.event, 1, 1,
    T('Guirlande de ballons', 'إكليل بالونات', 'سلسلة ديال البالونات', 'Balloon garland'),
    T('Version plus compacte de l’arche, idéale pour un coin photo ou une table.', 'نسخة أصغر من القوس، مثالية لركن الصور أو طاولة.', 'نسخة صغيرة من القوس، مزيانة لكوان التصاور ولا طبلة.', 'A more compact version, ideal for a photo corner or a table.')],
  ['fleurs-naturelles', 'decoration', 'fixed', 'fleurs', 2, 'maison', '', U.event, 1, 1,
    T('Compositions de fleurs naturelles', 'تنسيقات زهور طبيعية', 'تنسيق ديال الورد الطبيعي', 'Fresh flower arrangements'),
    T('Bouquets et compositions de saison, assortis à votre palette.', 'باقات وتنسيقات موسمية متناسقة مع ألوانك.', 'بوكيهات وتنسيقات ديال الموسم على حساب الألوان ديالك.', 'Seasonal bouquets and arrangements matched to your palette.')],
  ['fleurs-artificielles', 'decoration', 'fixed', 'fleurs', 1, 'maison', '', U.event, 1, 1,
    T('Compositions de fleurs artificielles', 'تنسيقات زهور اصطناعية', 'تنسيق ديال الورد الصناعي', 'Artificial flower arrangements'),
    T('Fleurs de qualité, même rendu visuel, souvent plus économique.', 'زهور ذات جودة بنفس المظهر، وغالبا أكثر اقتصادا.', 'ورد صناعي مزيان، نفس الشكل، وغالبا أرخص.', 'Quality faux flowers, same look, often more affordable.')],
  ['bougies-accessoires', 'decoration', 'fixed', 'accessoires', 2, 'maison', '', U.event, 1, 1,
    T('Bougies et accessoires', 'شموع وإكسسوارات', 'الشمع والإكسسوارات', 'Candles & accessories'),
    T('Bougies, photophores, plateaux, panneaux de bienvenue et petits détails.', 'شموع وفوانيس وصواني ولوحات ترحيب وتفاصيل صغيرة.', 'الشمع، الفنارات، الصّواني، لوحة مرحبا والتفاصيل الصغيرة.', 'Candles, holders, trays, welcome signs and small details.')],
  ['nappage-mobilier', 'decoration', 'per_guest', 'mobilier', 2, 'partner', '', U.guest, 1, 1,
    T('Nappage et mobilier', 'المفارش والأثاث', 'المفارش والفرنيتير', 'Linen & furniture'),
    T('Nappes, housses, chaises et tables selon le nombre d’invités (location partenaire).', 'مفارش وأغطية وكراسي وطاولات حسب عدد الضيوف (كراء عبر شريك).', 'المفارش، الكراسا والطّبالي على حساب عدد الضيوف (كرا مع شريك).', 'Tablecloths, covers, chairs and tables by guest count (partner rental).')],

  // B. Buffet
  ['buffet-sale-prestige', 'buffet', 'per_guest', 'buffet-sale', 3, 'maison', '', U.guest, 1, 1,
    T('Buffet salé — formule Prestige', 'بوفيه مالح — باقة بريستيج', 'البوفي المالح — بريستيج', 'Savoury buffet — Prestige'),
    T('Large assortiment de pièces salées, mini-pastillas, briouates et créations de saison.', 'تشكيلة واسعة من المملحات والبسطيلة الصغيرة والبريوات وإبداعات موسمية.', 'بزاف ديال الأنواع: المملحات، البسطيلة الصغيرة، البريوات وحوايج ديال الموسم.', 'Wide assortment of savoury bites, mini pastillas, briouates and seasonal creations.')],
  ['buffet-sale-classique', 'buffet', 'per_guest', 'buffet-sale', 2, 'maison', '', U.guest, 1, 1,
    T('Buffet salé — formule Classique', 'بوفيه مالح — باقة كلاسيكية', 'البوفي المالح — كلاسيك', 'Savoury buffet — Classic'),
    T('L’équilibre idéal : mini-sandwichs, briouates, pièces apéritives.', 'التوازن المثالي: سندويشات صغيرة وبريوات ومقبلات.', 'التوازن المزيان: ساندويتشات صغار، بريوات ومقبلات.', 'The ideal balance: mini sandwiches, briouates and appetisers.')],
  ['buffet-sale-essentiel', 'buffet', 'per_guest', 'buffet-sale', 1, 'maison', '', U.guest, 1, 1,
    T('Buffet salé — formule Essentielle', 'بوفيه مالح — باقة أساسية', 'البوفي المالح — بسيط', 'Savoury buffet — Essential'),
    T('Une sélection courte et soignée, adaptée aux budgets plus serrés.', 'تشكيلة قصيرة ومتقنة تناسب الميزانيات المحدودة.', 'شوية ديال الأنواع ولكن مزيانين، على قد الميزانية.', 'A short, careful selection for tighter budgets.')],
  ['mini-sandwichs', 'buffet', 'per_unit', 'sale-piece', 2, 'maison', '', U.piece, 10, 30,
    T('Mini-sandwichs', 'سندويشات صغيرة', 'ساندويتشات صغار', 'Mini sandwiches'),
    T('Assortiment de mini-sandwichs, à la pièce.', 'تشكيلة سندويشات صغيرة بالقطعة.', 'ساندويتشات صغار متنوعين، بالحبة.', 'Assorted mini sandwiches, per piece.')],
  ['briouates-pastillas', 'buffet', 'per_unit', 'sale-piece', 2, 'maison', '', U.piece, 10, 30,
    T('Briouates et mini-pastillas', 'بريوات وبسطيلة صغيرة', 'البريوات والبسطيلة الصغيرة', 'Briouates & mini pastillas'),
    T('Spécialités marocaines salées, à la pièce.', 'مملحات مغربية بالقطعة.', 'المملحات المغربية، بالحبة.', 'Moroccan savoury specialities, per piece.')],
  ['pieces-aperitives', 'buffet', 'per_unit', 'sale-piece', 2, 'maison', '', U.piece, 10, 30,
    T('Pièces apéritives', 'مقبلات', 'المقبلات', 'Appetisers'),
    T('Verrines, feuilletés et bouchées variées, à la pièce.', 'كؤوس صغيرة ومعجنات ولقيمات متنوعة بالقطعة.', 'فيرين، فوييتي ولقيمات متنوعين، بالحبة.', 'Verrines, puff pastries and assorted bites, per piece.')],
  ['boissons', 'buffet', 'per_guest', 'boissons', 2, 'maison', '', U.guest, 1, 1,
    T('Boissons', 'مشروبات', 'المشروبات', 'Drinks'),
    T('Jus, eaux aromatisées, thé et café, par invité.', 'عصائر ومياه منكهة وشاي وقهوة لكل ضيف.', 'العصير، الما بالنكهات، أتاي والقهوة، لكل ضيف.', 'Juices, infused waters, tea and coffee, per guest.')],
  ['presentation-buffet', 'buffet', 'fixed', 'presentation', 2, 'maison', '', U.event, 1, 1,
    T('Présentation et service du buffet', 'تقديم وخدمة البوفيه', 'التقديم والسيرفيس ديال البوفي', 'Buffet presentation & service'),
    T('Mise en place, vaisselle de présentation et réassort pendant l’événement.', 'التجهيز وأواني التقديم وإعادة التزويد خلال المناسبة.', 'التجهيز، الماعون ديال التقديم والتعمار وقت الحفلة.', 'Set-up, serving ware and replenishment during the event.')],

  // C. Pâtisserie
  ['gateau-personnalise', 'patisserie', 'fixed', 'gateau', 2, 'maison', 'cake', U.piece, 1, 1,
    T('Gâteau personnalisé', 'كعكة مخصصة', 'كيك على ذوقك', 'Custom cake'),
    T('Choisissez le modèle, la taille, le parfum, la couleur, le prénom et le message.', 'اختاري الشكل والحجم والنكهة واللون والاسم والرسالة.', 'ختاري الموديل، القد، البنة، اللون، السمية والميساج.', 'Choose model, size, flavour, colour, name and message.')],
  ['gateau-simple', 'patisserie', 'fixed', 'gateau', 1, 'maison', 'cake', U.piece, 1, 1,
    T('Gâteau décoré simple', 'كعكة مزينة بسيطة', 'كيك مزوّق بسيط', 'Simply decorated cake'),
    T('Un gâteau élégant à un étage, décor épuré et message personnalisé.', 'كعكة أنيقة بطابق واحد، زينة بسيطة ورسالة مخصصة.', 'كيك أنيق بطبقة وحدة، تزيين بسيط وميساج على ذوقك.', 'An elegant one-tier cake with clean decoration and a personal message.')],
  ['sables-decores', 'patisserie', 'per_unit', 'sables', 2, 'maison', 'cookie', U.piece, 12, 24,
    T('Sablés décorés', 'بسكويت مزين', 'فقاص وغريبة مزوّقين', 'Decorated shortbread'),
    T('Forme, couleur, prénom et date au choix, à la pièce.', 'الشكل واللون والاسم والتاريخ حسب اختيارك، بالقطعة.', 'الشكل، اللون، السمية والتاريخ على ذوقك، بالحبة.', 'Shape, colour, name and date of your choice, per piece.')],
  ['cupcakes', 'patisserie', 'per_unit', 'cupcakes', 2, 'maison', '', U.piece, 6, 12,
    T('Cupcakes', 'كب كيك', 'كب كيك', 'Cupcakes'),
    T('Cupcakes décorés aux couleurs de l’événement.', 'كب كيك مزين بألوان المناسبة.', 'كب كيك مزوّق بالألوان ديال الحفلة.', 'Cupcakes decorated in your event colours.')],
  ['cookies', 'patisserie', 'per_unit', 'cookies', 2, 'maison', '', U.piece, 12, 24,
    T('Cookies', 'كوكيز', 'كوكيز', 'Cookies'),
    T('Cookies moelleux, nature ou garnis.', 'كوكيز طرية، عادية أو محشوة.', 'كوكيز رطبين، عاديين ولا معمّرين.', 'Soft cookies, plain or filled.')],
  ['tartes', 'patisserie', 'per_unit', 'tartes', 2, 'maison', '', U.piece, 1, 2,
    T('Tartes', 'تارت', 'طارط', 'Tarts'),
    T('Tartes de saison, par tarte entière.', 'تارت موسمية، بالتارت الكاملة.', 'طارط ديال الموسم، بالطارط كاملة.', 'Seasonal tarts, per whole tart.')],
  ['sweet-table', 'patisserie', 'fixed', 'sweet-table', 2, 'maison', '', U.event, 1, 1,
    T('Sweet table complète', 'طاولة حلويات كاملة', 'طبلة الحلويات كاملة', 'Complete sweet table'),
    T('Assortiment de douceurs coordonnées et mise en scène de la table.', 'تشكيلة حلويات منسقة مع تزيين الطاولة.', 'حلويات متنوعة ومتناسقة مع تزيين الطبلة.', 'Coordinated sweets with full table styling.')],

  // D. Cadeaux
  ['cadeaux-invites', 'cadeaux', 'per_unit', 'cadeaux', 2, 'maison', 'gift', U.piece, 10, 30,
    T('Cadeaux invités personnalisés', 'هدايا مخصصة للضيوف', 'هدايا الضيوف بسمياتكم', 'Personalised guest favours'),
    T('Type de cadeau, emballage, étiquette, ruban et couleur au choix.', 'نوع الهدية والتغليف والملصق والشريط واللون حسب اختيارك.', 'نوع الهدية، التغليف، الإتيكيت، الشريطة واللون على ذوقك.', 'Choose favour type, packaging, tag, ribbon and colour.')],
  ['dragees', 'cadeaux', 'per_unit', 'dragees', 2, 'maison', '', U.box, 10, 30,
    T('Dragées', 'ملبس', 'الدراجي', 'Sugared almonds'),
    T('Dragées en boîtes ou sachets, aux couleurs choisies.', 'ملبس في علب أو أكياس بالألوان المختارة.', 'الدراجي فالعلب ولا الصاشيات بالألوان اللي ختاريتي.', 'Sugared almonds in boxes or pouches, in your colours.')],
  ['chmieat', 'cadeaux', 'per_unit', 'chmieat', 2, 'maison', '', U.piece, 10, 30,
    T('Chmieat', 'شميعات', 'الشميعات', 'Chmieat'),
    T('Petites douceurs traditionnelles présentées et personnalisées.', 'حلويات تقليدية صغيرة مقدمة ومخصصة.', 'حلويات تقليدية صغار مقدّمين بسمياتكم.', 'Traditional little treats, presented and personalised.')],
  ['petites-bougies', 'cadeaux', 'per_unit', 'bougies-cadeau', 2, 'maison', '', U.piece, 10, 30,
    T('Petites bougies', 'شموع صغيرة', 'شمع صغير', 'Little candles'),
    T('Mini-bougies parfumées à offrir, avec étiquette.', 'شموع صغيرة معطرة للإهداء مع ملصق.', 'شمع صغير معطّر للهدية، مع إتيكيت.', 'Scented mini candles to give away, with a tag.')],
  ['etiquettes-emballages', 'cadeaux', 'per_unit', 'emballages', 2, 'maison', '', U.piece, 10, 30,
    T('Boîtes, étiquettes et rubans personnalisés', 'علب وملصقات وأشرطة مخصصة', 'العلب، الإتيكيتات والشرائط بسمياتكم', 'Custom boxes, tags and ribbons'),
    T('Emballages personnalisés avec prénoms, date ou message.', 'تغليف مخصص بالأسماء أو التاريخ أو رسالة.', 'تغليف بالسميات، التاريخ ولا ميساج.', 'Personalised packaging with names, date or message.')],

  // E. Beauté
  ['makeup', 'beaute', 'fixed', 'makeup', 2, 'partner', '', U.person, 1, 1,
    T('Makeup Artist', 'خبيرة مكياج', 'ماكيوز', 'Make-up artist'),
    T('Maquillage professionnel pour le jour J (prestation partenaire).', 'مكياج احترافي ليوم المناسبة (خدمة عبر شريك).', 'ماكياج بروفيسيونيل لنهار الحفلة (مع شريك).', 'Professional make-up for the day (partner service).')],
  ['coiffure', 'beaute', 'fixed', 'coiffure', 2, 'partner', '', U.person, 1, 1,
    T('Coiffure', 'تصفيف الشعر', 'الحفافة', 'Hair styling'),
    T('Coiffure assortie à votre tenue (prestation partenaire).', 'تصفيف يتناسب مع لباسك (خدمة عبر شريك).', 'تسريحة على حساب اللبسة ديالك (مع شريك).', 'Hair styling to match your outfit (partner service).')],
  ['mise-en-beaute', 'beaute', 'fixed', 'mise-en-beaute', 2, 'partner', '', U.person, 1, 1,
    T('Mise en beauté', 'العناية والتجميل', 'التزيين', 'Beauty preparation'),
    T('Soins de préparation et mise en beauté (prestation partenaire).', 'عناية وتحضير وتجميل (خدمة عبر شريك).', 'العناية والتحضير والتزيين (مع شريك).', 'Preparation care and beauty touch-ups (partner service).')],

  // F. Coordination
  ['organisation-complete', 'coordination', 'fixed', 'coordination', 3, 'maison', '', U.event, 1, 1,
    T('Organisation complète', 'تنظيم كامل', 'التنظيم الكامل', 'Full organisation'),
    T('De la première idée au jour J : planification, prestataires, installation et accompagnement.', 'من الفكرة الأولى إلى يوم المناسبة: تخطيط ومقدمو خدمات وتركيب ومرافقة.', 'من أول فكرة حتى لنهار الحفلة: التخطيط، المتعاملين، التركيب والمرافقة.', 'From first idea to the day: planning, vendors, set-up and support.')],
  ['planification', 'coordination', 'fixed', 'coordination', 2, 'maison', '', U.event, 1, 1,
    T('Planification et coordination des prestataires', 'التخطيط وتنسيق مقدمي الخدمات', 'التخطيط والتنسيق مع المتعاملين', 'Planning & vendor coordination'),
    T('Rétroplanning, choix et coordination des prestataires.', 'جدول زمني واختيار وتنسيق مقدمي الخدمات.', 'البرنامج، الاختيار والتنسيق مع المتعاملين.', 'Timeline, vendor selection and coordination.')],
  ['installation', 'coordination', 'fixed', 'installation', 2, 'maison', '', U.event, 1, 1,
    T('Installation et préparation', 'التركيب والتحضير', 'التركيب والتوجاد', 'Set-up & preparation'),
    T('Montage, mise en place et démontage sur le lieu.', 'التركيب والتجهيز والتفكيك في المكان.', 'التركيب، التجهيز والتفكيك فالبلاصة.', 'Set-up, styling and take-down on site.')],
  ['accompagnement-jour-j', 'coordination', 'fixed', 'jour-j', 2, 'maison', '', U.event, 1, 1,
    T('Accompagnement le jour de l’événement', 'المرافقة يوم المناسبة', 'المرافقة نهار الحفلة', 'On-the-day coordination'),
    T('Une coordinatrice présente pour que vous profitiez pleinement.', 'منسقة حاضرة لتستمتعي بكل لحظة.', 'كاين اللي كينسق باش تفرحي وتعيشي اللحظة.', 'A coordinator on site so you can fully enjoy the day.')],
  ['photographie', 'coordination', 'fixed', 'photo', 2, 'partner', '', U.event, 1, 1,
    T('Photographie', 'التصوير الفوتوغرافي', 'التصاور', 'Photography'),
    T('Reportage photo de l’événement (prestation partenaire).', 'تغطية فوتوغرافية للمناسبة (خدمة عبر شريك).', 'تصاور ديال الحفلة (مع شريك).', 'Event photo coverage (partner service).')],
  ['video', 'coordination', 'fixed', 'video', 2, 'partner', '', U.event, 1, 1,
    T('Vidéo', 'التصوير بالفيديو', 'الفيديو', 'Video'),
    T('Film souvenir de l’événement (prestation partenaire).', 'فيديو تذكاري للمناسبة (خدمة عبر شريك).', 'فيديو ديال الذكرى (مع شريك).', 'Keepsake film of the event (partner service).')],
];

// Options: [service slug, label, type, role, affects_price, required, values[[label, swatch, token]]]
const COLORS = [
  [T('Rose poudré', 'وردي فاتح', 'وردي فاتح', 'Powder pink'), '#EBCFC8', 'rose'],
  [T('Crème', 'كريمي', 'كريمي', 'Cream'), '#F6EEDF', 'cream'],
  [T('Champagne', 'شامبانيا', 'شامبانيا', 'Champagne'), '#E6D3B3', 'champagne'],
  [T('Blanc', 'أبيض', 'بيض', 'White'), '#FFFFFF', 'white'],
  [T('Bleu poudré', 'أزرق فاتح', 'زرق فاتح', 'Powder blue'), '#CFDDEA', 'blue'],
  [T('Sauge', 'أخضر مريمي', 'خضر فاتح', 'Sage'), '#CBD5C0', 'sage'],
  [T('Lilas', 'ليلكي', 'موف فاتح', 'Lilac'), '#DCCFE6', 'lilac'],
];

const OPTIONS = [
  ['gateau-personnalise', T('Modèle', 'الشكل', 'الموديل', 'Model'), 'choice', 'model', 1, 1, [
    [T('Classique un étage', 'كلاسيكي بطابق واحد', 'كلاسيك طبقة وحدة', 'Classic one tier'), '', 'tiers-1'],
    [T('Deux étages', 'طابقان', 'جوج طبقات', 'Two tiers'), '', 'tiers-2'],
    [T('Trois étages', 'ثلاثة طوابق', 'تلت طبقات', 'Three tiers'), '', 'tiers-3'],
  ]],
  ['gateau-personnalise', T('Taille', 'الحجم', 'القد', 'Size'), 'choice', 'size', 1, 1, [
    [T('10–15 parts', '10–15 حصة', '10–15 طرف', '10–15 servings'), '', 's'],
    [T('20–30 parts', '20–30 حصة', '20–30 طرف', '20–30 servings'), '', 'm'],
    [T('40–60 parts', '40–60 حصة', '40–60 طرف', '40–60 servings'), '', 'l'],
  ]],
  ['gateau-personnalise', T('Parfum', 'النكهة', 'البنة', 'Flavour'), 'choice', 'flavor', 0, 1, [
    [T('Vanille', 'فانيليا', 'فانيلا', 'Vanilla'), '', 'vanilla'],
    [T('Chocolat', 'شوكولاتة', 'شكلاط', 'Chocolate'), '', 'chocolate'],
    [T('Fruits rouges', 'فواكه حمراء', 'الفواكه الحمرين', 'Red berries'), '', 'berries'],
    [T('Pistache', 'فستق', 'الفستق', 'Pistachio'), '', 'pistachio'],
  ]],
  ['gateau-personnalise', T('Couleur', 'اللون', 'اللون', 'Colour'), 'choice', 'color', 0, 0, COLORS],
  ['gateau-personnalise', T('Prénom', 'الاسم', 'السمية', 'Name'), 'text', 'name', 0, 0, []],
  ['gateau-personnalise', T('Message', 'الرسالة', 'الميساج', 'Message'), 'text', 'message', 0, 0, []],

  ['gateau-simple', T('Parfum', 'النكهة', 'البنة', 'Flavour'), 'choice', 'flavor', 0, 1, [
    [T('Vanille', 'فانيليا', 'فانيلا', 'Vanilla'), '', 'vanilla'],
    [T('Chocolat', 'شوكولاتة', 'شكلاط', 'Chocolate'), '', 'chocolate'],
  ]],
  ['gateau-simple', T('Couleur', 'اللون', 'اللون', 'Colour'), 'choice', 'color', 0, 0, COLORS],
  ['gateau-simple', T('Message', 'الرسالة', 'الميساج', 'Message'), 'text', 'message', 0, 0, []],

  ['sables-decores', T('Forme', 'الشكل', 'الشكل', 'Shape'), 'choice', 'shape', 0, 1, [
    [T('Rond', 'دائري', 'مدوّر', 'Round'), '', 'round'],
    [T('Cœur', 'قلب', 'قلب', 'Heart'), '', 'heart'],
    [T('Étoile', 'نجمة', 'نجمة', 'Star'), '', 'star'],
    [T('Nuage', 'سحابة', 'سحابة', 'Cloud'), '', 'cloud'],
  ]],
  ['sables-decores', T('Couleur', 'اللون', 'اللون', 'Colour'), 'choice', 'color', 0, 0, COLORS],
  ['sables-decores', T('Prénom', 'الاسم', 'السمية', 'Name'), 'text', 'name', 0, 0, []],
  ['sables-decores', T('Date', 'التاريخ', 'التاريخ', 'Date'), 'text', 'date', 0, 0, []],

  ['cadeaux-invites', T('Type de cadeau', 'نوع الهدية', 'نوع الهدية', 'Favour type'), 'choice', 'gift', 1, 1, [
    [T('Mini-bougie', 'شمعة صغيرة', 'شمعة صغيرة', 'Mini candle'), '', 'candle'],
    [T('Dragées', 'ملبس', 'دراجي', 'Sugared almonds'), '', 'dragees'],
    [T('Chmieat', 'شميعات', 'شميعات', 'Chmieat'), '', 'chmieat'],
    [T('Savon artisanal', 'صابون تقليدي', 'صابون بلدي', 'Artisan soap'), '', 'soap'],
  ]],
  ['cadeaux-invites', T('Emballage', 'التغليف', 'التغليف', 'Packaging'), 'choice', 'packaging', 1, 1, [
    [T('Sachet organza', 'كيس أورغانزا', 'صاشي أورغانزا', 'Organza pouch'), '', 'pouch'],
    [T('Boîte kraft', 'علبة كرتونية', 'علبة كرافت', 'Kraft box'), '', 'box'],
    [T('Boîte transparente', 'علبة شفافة', 'علبة شفافة', 'Clear box'), '', 'clear'],
  ]],
  ['cadeaux-invites', T('Couleur', 'اللون', 'اللون', 'Colour'), 'choice', 'color', 0, 0, COLORS],
  ['cadeaux-invites', T('Ruban', 'الشريط', 'الشريطة', 'Ribbon'), 'choice', 'ribbon', 0, 0, [
    [T('Satin doré', 'ساتان ذهبي', 'ساتان دهبي', 'Gold satin'), '#C9A961', 'gold'],
    [T('Satin rose', 'ساتان وردي', 'ساتان وردي', 'Pink satin'), '#E4B7AE', 'pink'],
    [T('Coton naturel', 'قطن طبيعي', 'قطن طبيعي', 'Natural cotton'), '#E9DFCF', 'natural'],
    [T('Velours blanc', 'مخمل أبيض', 'موبرة بيضة', 'White velvet'), '#FBFAF7', 'white'],
  ]],
  ['cadeaux-invites', T('Texte de l’étiquette', 'نص الملصق', 'الكتابة ديال الإتيكيت', 'Tag text'), 'text', 'label', 0, 0, []],
];

const EVENTS = [
  ['baby-shower', 'baby', T('Baby shower', 'حفل استقبال المولود', 'بيبي شاور', 'Baby shower')],
  ['gender-reveal', 'heart', T('Gender reveal', 'حفل كشف جنس المولود', 'جوندر ريفيل', 'Gender reveal')],
  ['khotba-fiancailles', 'ring', T('Khotba et fiançailles', 'الخطوبة', 'الخطوبة', 'Khotba & engagement')],
  ['anniversaire', 'cake', T('Anniversaire', 'عيد ميلاد', 'عيد الميلاد', 'Birthday')],
  ['sbou3', 'moon', T('Sbou3 et naissance', 'السبوع والولادة', 'السبوع', 'Sbou3 & birth')],
  ['henna', 'henna', T('Henna', 'ليلة الحناء', 'الحنة', 'Henna')],
  ['brunch', 'cup', T('Brunch', 'برانش', 'برانش', 'Brunch')],
  ['reception-privee', 'glass', T('Réception privée', 'حفل خاص', 'حفلة خاصة', 'Private reception')],
  ['celebration-familiale', 'home', T('Célébration familiale', 'احتفال عائلي', 'حفلة عائلية', 'Family celebration')],
  ['autre', 'sparkle', T('Autre événement', 'مناسبة أخرى', 'مناسبة أخرى', 'Other event')],
];

// [kind, slug, name, colors]
const STYLES = [
  ['theme', 'boheme', T('Bohème', 'بوهيمي', 'بوهيم', 'Boho'), []],
  ['theme', 'champetre', T('Champêtre', 'ريفي', 'عروبي أنيق', 'Country garden'), []],
  ['theme', 'classique-chic', T('Classique chic', 'كلاسيكي أنيق', 'كلاسيك شيك', 'Classic chic'), []],
  ['theme', 'moderne-minimal', T('Moderne et minimal', 'عصري وبسيط', 'مودرن وبسيط', 'Modern minimal'), []],
  ['theme', 'oriental-raffine', T('Oriental raffiné', 'شرقي راقٍ', 'مغربي راقي', 'Refined oriental'), []],
  ['theme', 'feerique', T('Féerique', 'خيالي', 'بحال الحلمة', 'Fairytale'), []],
  ['palette', 'rose-or', T('Rose poudré et or', 'وردي وذهبي', 'وردي ودهبي', 'Powder pink & gold'), ['#EBCFC8', '#F6EEDF', '#C9A961']],
  ['palette', 'beige-creme', T('Beige et crème', 'بيج وكريمي', 'بيج وكريمي', 'Beige & cream'), ['#E8DCCB', '#F7F1E7', '#BFA88A']],
  ['palette', 'sauge-blanc', T('Sauge et blanc', 'مريمي وأبيض', 'خضر فاتح وبيض', 'Sage & white'), ['#CBD5C0', '#FFFFFF', '#9FAF94']],
  ['palette', 'bleu-poudre', T('Bleu poudré', 'أزرق فاتح', 'زرق فاتح', 'Powder blue'), ['#CFDDEA', '#F4F7FA', '#A9BCCF']],
  ['palette', 'lilas-perle', T('Lilas et perle', 'ليلكي ولؤلؤي', 'موف ولولي', 'Lilac & pearl'), ['#DCCFE6', '#F5F1F7', '#B7A3C9']],
  ['palette', 'terracotta-sable', T('Terracotta et sable', 'طيني ورملي', 'طيني ورملي', 'Terracotta & sand'), ['#D9A58E', '#F1E4D3', '#B97A63']],
  ['ambiance', 'intime', T('Intime et chaleureuse', 'حميمية ودافئة', 'عائلية ودافية', 'Intimate & warm'), []],
  ['ambiance', 'festive', T('Festive', 'احتفالية', 'فيها الفرحة والنشاط', 'Festive'), []],
  ['ambiance', 'elegante', T('Élégante', 'أنيقة', 'أنيقة', 'Elegant'), []],
  ['ambiance', 'romantique', T('Romantique', 'رومانسية', 'رومانسية', 'Romantic'), []],
  ['decor', 'floral', T('Floral généreux', 'زهور وفيرة', 'بزاف ديال الورد', 'Lush florals'), []],
  ['decor', 'ballons', T('Ballons', 'بالونات', 'البالونات', 'Balloons'), []],
  ['decor', 'epure', T('Épuré', 'بسيط', 'بسيط ونقي', 'Pared-back'), []],
  ['decor', 'traditionnel', T('Traditionnel marocain', 'مغربي تقليدي', 'مغربي تقليدي', 'Traditional Moroccan'), []],
];

// Provisional inspirations (no photo yet): [title, events, themes, palette]
const INSPIRATIONS = [
  [T('Douceur poudrée', 'نعومة وردية', 'نعومة وردية', 'Powdered softness'), ['baby-shower', 'sbou3'], ['feerique', 'classique-chic'], 'rose-or'],
  [T('Nuage bleu', 'سحابة زرقاء', 'سحابة زرقة', 'Blue cloud'), ['baby-shower', 'gender-reveal'], ['feerique'], 'bleu-poudre'],
  [T('Surprise en deux couleurs', 'مفاجأة بلونين', 'مفاجأة بجوج ألوان', 'Two-colour surprise'), ['gender-reveal'], ['moderne-minimal'], 'lilas-perle'],
  [T('Khotba en champagne', 'خطوبة بلون الشامبانيا', 'خطوبة شامبانيا', 'Champagne khotba'), ['khotba-fiancailles'], ['classique-chic', 'oriental-raffine'], 'beige-creme'],
  [T('Henna dorée', 'حناء ذهبية', 'حنة دهبية', 'Golden henna'), ['henna'], ['oriental-raffine'], 'terracotta-sable'],
  [T('Brunch au jardin', 'برانش في الحديقة', 'برانش فالجردة', 'Garden brunch'), ['brunch', 'celebration-familiale'], ['champetre', 'boheme'], 'sauge-blanc'],
  [T('Anniversaire pastel', 'عيد ميلاد بألوان هادئة', 'عيد ميلاد بألوان فاتحين', 'Pastel birthday'), ['anniversaire'], ['feerique', 'moderne-minimal'], 'lilas-perle'],
  [T('Réception épurée', 'حفل بسيط وأنيق', 'حفلة بسيطة وأنيقة', 'Refined reception'), ['reception-privee'], ['moderne-minimal', 'classique-chic'], 'beige-creme'],
  [T('Sbou3 tout en tendresse', 'سبوع بكل حنان', 'سبوع كلو حنان', 'Tender sbou3'), ['sbou3'], ['oriental-raffine', 'classique-chic'], 'sauge-blanc'],
  [T('Bohème rose', 'بوهيمي وردي', 'بوهيم وردي', 'Pink boho'), ['baby-shower', 'anniversaire', 'brunch'], ['boheme'], 'rose-or'],
  [T('Fiançailles romantiques', 'خطوبة رومانسية', 'خطوبة رومانسية', 'Romantic engagement'), ['khotba-fiancailles'], ['feerique', 'classique-chic'], 'rose-or'],
  [T('Fête de famille terracotta', 'احتفال عائلي بألوان دافئة', 'حفلة عائلية بألوان دافيين', 'Terracotta family party'), ['celebration-familiale', 'reception-privee'], ['boheme', 'champetre'], 'terracotta-sable'],
];

// Provisional pack structures (no price): [name, desc, events, services]
const PACKS = [
  [T('Pack Douceur', 'باقة النعومة', 'باك النعومة', 'Douceur pack'),
    T('Décoration essentielle, gâteau personnalisé et cadeaux invités.', 'تزيين أساسي وكعكة مخصصة وهدايا للضيوف.', 'ديكور بسيط، كيك على ذوقك وهدايا الضيوف.', 'Essential decoration, custom cake and guest favours.'),
    ['baby-shower', 'gender-reveal', 'sbou3', 'anniversaire'], [['deco-espace-essentiel', 1], ['gateau-personnalise', 1], ['cadeaux-invites', 30]]],
  [T('Pack Réception', 'باقة الاستقبال', 'باك الاستقبال', 'Reception pack'),
    T('Décoration signature, buffet classique, présentation et installation.', 'تزيين سيغنتشر وبوفيه كلاسيكي وتقديم وتركيب.', 'ديكور سينياتور، بوفي كلاسيك، التقديم والتركيب.', 'Signature decoration, classic buffet, presentation and set-up.'),
    ['khotba-fiancailles', 'reception-privee', 'celebration-familiale', 'henna'], [['deco-espace-signature', 1], ['buffet-sale-classique', 1], ['presentation-buffet', 1], ['installation', 1]]],
  [T('Pack Brunch', 'باقة البرانش', 'باك البرانش', 'Brunch pack'),
    T('Décoration de tables, buffet essentiel, boissons et sweet table.', 'تزيين الطاولات وبوفيه أساسي ومشروبات وطاولة حلويات.', 'تزيين الطّبالي، بوفي بسيط، المشروبات وطبلة الحلويات.', 'Table decoration, essential buffet, drinks and sweet table.'),
    ['brunch', 'celebration-familiale', 'anniversaire'], [['deco-tables', 4], ['buffet-sale-essentiel', 1], ['boissons', 1], ['sweet-table', 1]]],
];

const FAQS = [
  [T('Comment est calculée l’estimation ?', 'كيف يتم حساب التقدير؟', 'كيفاش كيتحسب التقدير؟', 'How is the estimate calculated?'),
    T('L’estimation additionne les tarifs enregistrés par Maison Farha pour chaque prestation choisie (forfait, par invité ou par unité) et les suppléments des options. C’est une indication : le devis final dépend des disponibilités, des quantités, des prestataires et de la validation de l’équipe.',
      'يجمع التقدير الأسعار التي سجلتها ميزون فرحة لكل خدمة مختارة (مبلغ ثابت أو لكل ضيف أو لكل وحدة) مع إضافات الخيارات. إنه تقدير فقط: العرض النهائي يعتمد على التوفر والكميات ومقدمي الخدمات وموافقة الفريق.',
      'التقدير كيجمع الأثمنة اللي داخلين ميزون فرحة لكل خدمة ختاريتيها (ثمن واحد، لكل ضيف ولا بالحبة) مع الزيادات ديال الاختيارات. غير تقدير: الديفي النهائي كيتعلق بالتوفر، الكميات، المتعاملين والموافقة ديال الفريق.',
      'The estimate adds up the rates Maison Farha has set for each chosen service (flat, per guest or per unit) plus option supplements. It is indicative: the final quote depends on availability, quantities, vendors and the team’s approval.'),
    'estimation prix calcul total tarif estimate price cost تقدير ثمن سعر الثمن شحال'],
  [T('Pourquoi certains prix indiquent « Prix à confirmer » ?', 'لماذا تظهر بعض الأسعار «السعر قيد التأكيد»؟', 'علاش شي أثمنة مكتوب فيهم «الثمن غادي يتأكد»؟', 'Why do some prices say “Price to be confirmed”?'),
    T('Certains tarifs dépendent de nombreux paramètres et ne sont pas encore renseignés en ligne. Vous pouvez quand même les sélectionner : l’équipe vous enverra un devis personnalisé.',
      'بعض الأسعار تعتمد على عدة عوامل ولم تُدرج بعد على الموقع. يمكنك اختيارها رغم ذلك وسيرسل لك الفريق عرض سعر مخصص.',
      'شي أثمنة كيتعلقو بزاف ديال الحوايج وباقي ما تزادوش فالموقع. تقدري تختاريهم عادي والفريق غادي يصيفط ليك ديفي.',
      'Some rates depend on many factors and are not online yet. You can still select them: the team will send you a personalised quote.'),
    'confirmer prix à confirmer confirm تأكيد يتأكد'],
  [T('Dois-je créer un compte ?', 'هل يجب إنشاء حساب؟', 'واش خاصني نصاوب كونط؟', 'Do I need an account?'),
    T('Non. Vous pouvez créer votre événement et demander un devis sans compte. Un compte vous permet simplement de retrouver votre projet et vos réponses depuis n’importe quel appareil.',
      'لا. يمكنك إنشاء مناسبتك وطلب عرض سعر دون حساب. الحساب يتيح لك فقط استرجاع مشروعك والردود من أي جهاز.',
      'لا. تقدري تصاوبي الحفلة وتطلبي ديفي بلا كونط. الكونط غير باش تلقاي المشروع والأجوبة من أي تيليفون ولا بيسي.',
      'No. You can create your event and request a quote without an account. An account simply lets you find your project and replies from any device.'),
    'compte inscription connexion account login register حساب كونط تسجيل'],
  [T('Ma réservation est-elle confirmée après l’envoi ?', 'هل يتم تأكيد الحجز بعد الإرسال؟', 'واش الحجز تأكد ملي صيفطت؟', 'Is my booking confirmed once I submit?'),
    T('Pas encore : l’envoi transmet votre projet à l’équipe. Maison Farha étudie la demande, vérifie les disponibilités et vous répond avec un devis. La réservation n’est confirmée qu’après validation commune.',
      'ليس بعد: الإرسال ينقل مشروعك إلى الفريق. تدرس ميزون فرحة الطلب وتتحقق من التوفر ثم ترد بعرض سعر. لا يتأكد الحجز إلا بعد الموافقة المشتركة.',
      'مازال: الإرسال كيوصّل المشروع للفريق. ميزون فرحة كتشوف الطلب، كتأكد من التوفر وكترد عليك بديفي. الحجز ما كيتأكدش حتى توافقو بجوج.',
      'Not yet: submitting sends your project to the team. Maison Farha reviews it, checks availability and replies with a quote. The booking is confirmed only after mutual approval.'),
    'réservation confirmé confirmation booking confirmed حجز تأكيد مأكد'],
  [T('Dans quelles villes intervenez-vous ?', 'في أي مدن تعملون؟', 'فين كتخدمو؟', 'Which cities do you cover?'),
    T('Maison Farha est basée à Tanger. Pour un événement dans une autre ville, indiquez-la dans votre projet : l’équipe vous dira ce qui est possible.',
      'ميزون فرحة مقرها في طنجة. إذا كانت مناسبتك في مدينة أخرى، اذكريها في مشروعك وسيخبرك الفريق بما هو ممكن.',
      'ميزون فرحة كاينة فطنجة. إلا كانت الحفلة فمدينة أخرى، كتبيها فالمشروع والفريق غادي يقول ليك شنو ممكن.',
      'Maison Farha is based in Tangier. For an event in another city, mention it in your project and the team will tell you what is possible.'),
    'ville tanger tangier city où lieu مدينة طنجة فين'],
  [T('Puis-je modifier mon projet après l’envoi ?', 'هل يمكنني تعديل مشروعي بعد الإرسال؟', 'واش نقدر نبدل المشروع من بعد ما صيفطتو؟', 'Can I change my project after submitting?'),
    T('Oui. Votre projet reste modifiable ; vous pouvez envoyer une nouvelle demande ou écrire à l’équipe depuis votre espace.',
      'نعم. يبقى مشروعك قابلا للتعديل، ويمكنك إرسال طلب جديد أو مراسلة الفريق من فضائك.',
      'إيه. المشروع ديالك كيبقى قابل للتبديل، وتقدري تصيفطي طلب جديد ولا تكتبي للفريق من الفضاء ديالك.',
      'Yes. Your project stays editable; you can send a new request or write to the team from your space.'),
    'modifier changer modification change edit تعديل نبدل بدل'],
];

const SETTINGS = {
  whatsapp_number: '',
  contact_email: '',
  contact_phone: '',
  instagram_url: '',
  address: 'Tanger, Maroc',
  currency: 'MAD',
  quote_counter: '0',
  assistant_ai_enabled: '1',
};

export function seed(db) {
  for (const [k, v] of Object.entries(SETTINGS)) {
    db.prepare('INSERT OR IGNORE INTO settings (key, value) VALUES (?, ?)').run(k, v);
  }
  const catIds = {};
  CATEGORIES.forEach(([slug, icon, name, desc], i) => {
    const r = db
      .prepare('INSERT INTO categories (slug, name, description, icon, sort) VALUES (?, ?, ?, ?, ?)')
      .run(slug, name, desc, icon, i);
    catIds[slug] = r.lastInsertRowid;
  });
  const svcIds = {};
  SERVICES.forEach(([slug, cat, mode, family, level, provider, preview, unit, minQ, defQ, name, desc], i) => {
    const r = db
      .prepare(
        `INSERT INTO services (category_id, slug, name, description, pricing_mode, price, unit, min_qty, default_qty,
          family, level, provider, preview, sort) VALUES (?, ?, ?, ?, ?, NULL, ?, ?, ?, ?, ?, ?, ?, ?)`
      )
      .run(catIds[cat], slug, name, desc, mode, unit, minQ, defQ, family, level, provider, preview, i);
    svcIds[slug] = r.lastInsertRowid;
  });
  OPTIONS.forEach(([svc, label, type, role, affects, required, values], i) => {
    const r = db
      .prepare(
        `INSERT INTO service_options (service_id, label, type, role, affects_price, required, max_length, sort)
         VALUES (?, ?, ?, ?, ?, ?, ?, ?)`
      )
      .run(svcIds[svc], label, type, role, affects, required, role === 'message' ? 60 : 30, i);
    values.forEach(([vl, swatch, token], j) => {
      db.prepare(
        'INSERT INTO option_values (option_id, label, price_delta, swatch, token, sort) VALUES (?, ?, NULL, ?, ?, ?)'
      ).run(r.lastInsertRowid, vl, swatch, token, j);
    });
  });
  EVENTS.forEach(([slug, icon, name], i) => {
    db.prepare('INSERT INTO event_types (slug, name, icon, sort) VALUES (?, ?, ?, ?)').run(slug, name, icon, i);
  });
  STYLES.forEach(([kind, slug, name, colors], i) => {
    db.prepare('INSERT INTO style_options (kind, slug, name, colors, sort) VALUES (?, ?, ?, ?, ?)').run(
      kind,
      slug,
      name,
      JSON.stringify(colors),
      i
    );
  });
  INSPIRATIONS.forEach(([title, events, themes, palette], i) => {
    db.prepare('INSERT INTO inspirations (title, event_types, themes, palette, sort) VALUES (?, ?, ?, ?, ?)').run(
      title,
      JSON.stringify(events),
      JSON.stringify(themes),
      palette,
      i
    );
  });
  PACKS.forEach(([name, desc, events, items], i) => {
    const r = db
      .prepare('INSERT INTO packs (name, description, event_types, price, sort) VALUES (?, ?, ?, NULL, ?)')
      .run(name, desc, JSON.stringify(events), i);
    for (const [svc, qty] of items) {
      db.prepare('INSERT INTO pack_items (pack_id, service_id, qty) VALUES (?, ?, ?)').run(r.lastInsertRowid, svcIds[svc], qty);
    }
  });
  FAQS.forEach(([q, a, kw], i) => {
    db.prepare('INSERT INTO faqs (question, answer, keywords, sort) VALUES (?, ?, ?, ?)').run(q, a, kw, i);
  });
}
