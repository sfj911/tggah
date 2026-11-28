/* طقّة — حقول تحضير مدرستي الكاملة (مثل «تقرير الحصة»)
   يكمل أي تحضير بالحقول التي تطلبها مدرستي في «إعداد الدرس»:
   التهيئة، مفردات الدرس، الأهداف، استراتيجيات التدريس (+أخرى)، الوسائل التعليمية،
   مهارات التفكير، إغلاق الدرس، تعليمات المعلم، ومقترح الإثراء والنشاط.
   قوالب جاهزة حسب نوع المادة؛ لا تستبدل ما كتبه المعلم بنفسه. */
(function () {
  'use strict';
  const txt = x => String(x ?? '').trim();
  const norm = s => txt(s).replace(/[ً-ْٰـ]/g, '').replace(/[إأآٱ]/g, 'ا').replace(/ى/g, 'ي').replace(/ة/g, 'ه');

  // خيارات مدرستي كما تظهر في نموذج «إعداد الدرس»
  const M_STRATEGIES = ['التعلم التعاوني', 'التعلم الذاتي', 'التعلم بالاكتشاف', 'العصف الذهني'];
  const M_TOOLS = ['الكتاب', 'كتب الكترونية', 'السبورة التقليدية', 'الأقلام', 'جهاز الحاسب', 'صورة توضيحية', 'عروض تقديمية', 'الوسائط المتعددة (سمعية - بصرية)'];

  function group(subject) {
    const s = norm(subject);
    if (/قران|اسلاميه|توحيد|فقه|حديث|تفسير|تجويد/.test(s)) return 'quran';
    if (/رياضيات/.test(s)) return 'math';
    if (/علوم|كيمياء|فيزياء|احياء|بيئه/.test(s)) return 'science';
    if (/انجليزي|english/i.test(s)) return 'english';
    if (/لغتي|عربيه|لغه عربيه|نحو|ادب/.test(s)) return 'arabic';
    if (/اجتماعي|تاريخ|جغرافيا|وطنيه|مواطنه/.test(s)) return 'social';
    if (/فنيه|فنون|تربيه فنيه/.test(s)) return 'art';
    if (/بدنيه|رياضه/.test(s)) return 'pe';
    if (/رقميه|حاسب|تقنيه|مهارات رقميه/.test(s)) return 'digital';
    if (/حياتيه|اسريه/.test(s)) return 'life';
    return 'general';
  }

  const THINK = {
    quran: t => `مهارة التمييز السمعي: استمع جيدًا لتلاوة المعلم في درس «${t}» وميّز النطق الصحيح للحروف وحاول تقليده. مهارة التذكر والتتابع: حاول أن تتذكر ما تعلمته اليوم بالترتيب الصحيح. مهارة الربط: اربط معاني الدرس بسلوكك في حياتك اليومية.`,
    math: t => `مهارة حل المشكلات: اقرأ المسألة في درس «${t}» وحدّد المعطيات والمطلوب قبل الحل. مهارة الاستنتاج: استنتج القاعدة من الأمثلة المحلولة. مهارة التحقق: تحقّق من معقولية إجابتك بطريقة أخرى.`,
    science: t => `مهارة الملاحظة: لاحظ الظاهرة أو الصورة في درس «${t}» وسجّل ملاحظاتك. مهارة التصنيف: صنّف الأشياء حسب خصائصها المشتركة. مهارة الاستنتاج: استنتج العلاقة بين السبب والنتيجة.`,
    arabic: t => `مهارة الفهم القرائي: اقرأ نص درس «${t}» وحدّد فكرته الرئيسة. مهارة التحليل: ميّز عناصر الدرس وأمثلته. مهارة التطبيق: وظّف ما تعلمته في جمل من إنشائك.`,
    english: t => `مهارة الاستماع والفهم: استمع لمفردات درس «${t}» وكرّرها بنطق صحيح. مهارة التصنيف: صنّف المفردات حسب معناها. مهارة التطبيق: استخدم المفردات في جمل بسيطة.`,
    social: t => `مهارة الملاحظة والتحليل: حلّل الصور والخرائط في درس «${t}». مهارة المقارنة: قارن بين المفاهيم الواردة في الدرس. مهارة الربط: اربط ما تعلمته بالواقع وبوطنك.`,
    art: t => `مهارة التخيّل والإبداع: تخيّل عملًا فنيًا جديدًا مرتبطًا بدرس «${t}». مهارة الملاحظة البصرية: لاحظ الألوان والأشكال والخطوط في الأعمال المعروضة. مهارة النقد الفني: صف عملك وعمل زملائك وعبّر عن رأيك فيه بلطف.`,
    pe: t => `مهارة الملاحظة الحركية: لاحظ أداء النموذج لمهارة «${t}» بدقة. مهارة التحليل: قسّم المهارة إلى خطوات وتدرّب على كل خطوة. مهارة التقييم الذاتي: قيّم أداءك وحدّد ما تحتاج إلى تحسينه.`,
    digital: t => `مهارة التفكير الخوارزمي: رتّب خطوات العمل في درس «${t}» بشكل منطقي. مهارة حل المشكلات: ابحث عن سبب الخطأ وجرّب حلولًا مختلفة. مهارة التحقق: اختبر عملك وتأكد من صحة النتيجة.`,
    life: t => `مهارة اتخاذ القرار: اختر التصرف المناسب في مواقف درس «${t}». مهارة التطبيق العملي: طبّق ما تعلمته في المنزل والمدرسة. مهارة التقييم: قيّم نتائج تطبيقك وحدّد ما يمكن تحسينه.`,
    general: t => `مهارة الملاحظة: لاحظ الأمثلة والصور في درس «${t}». مهارة الاستنتاج: استنتج الفكرة الرئيسة مما تعلمته. مهارة الربط: اربط الدرس بحياتك اليومية.`
  };

  const INTRO = {
    quran: t => `نبدأ درسنا «${t}» بالاستماع إلى تلاوة مميزة، ثم نسأل: ماذا لاحظت؟ وما الذي تعرفه عن هذا الموضوع؟ استعد لتتعلم شيئًا جديدًا يقربك من الله تعالى.`,
    math: t => `نبدأ درس «${t}» بموقف من حياتنا اليومية: كيف نستخدم الأعداد والحساب في هذا الموقف؟ فكّر في الإجابة، وسنكتشف معًا الطريقة الصحيحة.`,
    science: t => `نبدأ درس «${t}» بصورة أو ظاهرة من حولنا: ماذا تلاحظ؟ ولماذا تحدث برأيك؟ دوّن توقعك، وسنتحقق منه خلال الدرس.`,
    arabic: t => `نبدأ درس «${t}» بسؤال: ماذا تتوقع أن نتعلم من عنوان الدرس؟ شارك زملاءك توقعك، ثم نقرأ معًا لنتحقق.`,
    art: t => `نبدأ درس «${t}» بعرض أعمال فنية جميلة: ما الذي يلفت انتباهك فيها؟ وما الألوان والأشكال التي تراها؟ استعد لتصنع عملك الفني الخاص.`,
    pe: t => `نبدأ درس «${t}» بإحماء خفيف، ثم نشاهد نموذجًا للمهارة: ما الخطوات التي لاحظتها؟ استعد لتجربتها بنفسك بأمان.`,
    general: t => `نبدأ درس «${t}» بسؤال مثير للتفكير: ماذا تعرف عن هذا الموضوع؟ وما الذي تود أن تتعلمه؟ شارك زملاءك أفكارك.`
  };
  const INSTR = {
    quran: 'ركز يا بطل على الاستماع جيدًا لتلاوة المعلم، وحاول تقليد نطقه بدقة، وانتبه لمخارج الحروف. كرّر ما تعلمته حتى يثبت في ذهنك، ولا تتردد في السؤال عن أي كلمة لم تفهمها.',
    math: 'اقرأ المسألة بتمعّن، واكتب خطوات الحل بترتيب ووضوح، وتحقّق من إجابتك قبل تسليمها. لا تتردد في السؤال عن أي خطوة لم تتضح لك.',
    science: 'لاحظ بدقة وسجّل ملاحظاتك، والتزم بقواعد السلامة في أي نشاط عملي، وشارك زملاءك في المناقشة، واسأل عن أي فكرة لم تتضح.',
    arabic: 'اقرأ النص قراءة متأنية، وانتبه لضبط الكلمات ومعانيها، ودوّن المفردات الجديدة في دفترك، وشارك في المناقشة بثقة.',
    english: 'استمع جيدًا وكرّر الكلمات بصوت واضح، ودوّن المفردات الجديدة، ولا تخف من الخطأ؛ فالتدريب هو طريق الإتقان.',
    art: 'استمتع بعملك الفني، وجرّب ألوانًا وأفكارًا جديدة، وحافظ على نظافة أدواتك ومكانك، واحترم أعمال زملائك.',
    pe: 'التزم بالإحماء قبل النشاط وبقواعد السلامة، واتبع تعليمات المعلم، وشجّع زملاءك، واشرب الماء بعد النشاط.',
    general: 'انتبه لشرح المعلم، وشارك زملاءك في الأنشطة، ودوّن أهم ما تعلمته، ولا تتردد في السؤال عن أي نقطة لم تفهمها.'
  };

  const TOOLS_BY = {
    quran: ['الكتاب', 'كتب الكترونية', 'السبورة التقليدية', 'الأقلام', 'جهاز الحاسب', 'عروض تقديمية', 'الوسائط المتعددة (سمعية - بصرية)'],
    science: ['الكتاب', 'السبورة التقليدية', 'الأقلام', 'جهاز الحاسب', 'صورة توضيحية', 'عروض تقديمية'],
    art: ['الكتاب', 'الأقلام', 'صورة توضيحية', 'عروض تقديمية'],
    english: ['الكتاب', 'السبورة التقليدية', 'الأقلام', 'عروض تقديمية', 'الوسائط المتعددة (سمعية - بصرية)'],
    digital: ['الكتاب', 'جهاز الحاسب', 'عروض تقديمية'],
    math: ['الكتاب', 'السبورة التقليدية', 'الأقلام', 'جهاز الحاسب', 'عروض تقديمية'],
    pe: ['صورة توضيحية', 'الوسائط المتعددة (سمعية - بصرية)'],
    general: ['الكتاب', 'كتب الكترونية', 'السبورة التقليدية', 'الأقلام', 'عروض تقديمية']
  };
  const STRAT_DEFAULT = { quran: ['التعلم التعاوني', 'التعلم الذاتي'], math: ['التعلم التعاوني', 'التعلم بالاكتشاف'], science: ['التعلم بالاكتشاف', 'العصف الذهني'], art: ['التعلم الذاتي', 'العصف الذهني'], pe: ['التعلم التعاوني', 'التعلم الذاتي'], general: ['التعلم التعاوني', 'العصف الذهني'] };

  const lines = s => txt(s).split(/\n+|(?<=[.؟?!])\s+(?=\S)/).map(x => x.replace(/^[\s\d٠-٩\-–•*.)(]+/, '').trim()).filter(x => x.length > 2);

  function closure(t, assessment) {
    const qs = lines(assessment).filter(x => /[؟?]$/.test(x) || /^(اذكر|وضح|عدد|بين|ما|كيف|لماذا|متى|اين|أين|قارن|صنف|حل|اكتب)/.test(x)).slice(0, 3);
    const base = [`ما أهم ما تعلمته اليوم في درس «${t}»؟`, 'اذكر مثالًا يوضح ما تعلمته.', 'كيف تستفيد مما تعلمته في حياتك اليومية؟', 'ما السؤال الذي ما زال لديك عن الدرس؟'];
    return [...qs, ...base].slice(0, 5).map((q, i) => (i + 1) + '. ' + q).join('\n');
  }
  function vocab(t, plan) {
    if (txt(plan.vocab)) return txt(plan.vocab);
    return `مفردات درس «${t}»: يتعرّف الطالب على معاني الكلمات والمصطلحات الجديدة الواردة في الدرس، ويكتبها في دفتره، ويوظّفها في جمل من إنشائه.`;
  }

  function strategies(plan, g) {
    const given = (plan.strategies || []).map(txt).filter(Boolean);
    const matched = [], other = [];
    for (const s of given) {
      const m = M_STRATEGIES.find(x => norm(x) === norm(s) || norm(s).includes(norm(x)));
      if (m) { if (!matched.includes(m)) matched.push(m); } else other.push(s);
    }
    const mStrategies = matched.length ? matched : (STRAT_DEFAULT[g] || STRAT_DEFAULT.general).slice();
    return { mStrategies, otherStrategy: txt(plan.otherStrategy) || other.slice(0, 3).join('، ') };
  }

  /** يكمل التحضير بحقول مدرستي الناقصة فقط */
  function build(plan) {
    const p = { ...(plan || {}) };
    const t = txt(p.title) || 'الدرس';
    const g = group(p.subject);
    if (!txt(p.intro)) p.intro = (INTRO[g] || INTRO.general)(t);
    if (!txt(p.vocab)) p.vocab = vocab(t, p);
    if (!txt(p.thinking)) p.thinking = (THINK[g] || THINK.general)(t);
    if (!txt(p.closure)) p.closure = closure(t, p.assessment);
    if (!txt(p.guidance)) p.guidance = INSTR[g] || INSTR.general;
    if (!Array.isArray(p.tools) || !p.tools.length) p.tools = (TOOLS_BY[g] || TOOLS_BY.general).slice();
    const st = strategies(p, g);
    if (!Array.isArray(p.mStrategies) || !p.mStrategies.length) p.mStrategies = st.mStrategies;
    if (!txt(p.otherStrategy)) p.otherStrategy = st.otherStrategy;
    if (!txt(p.lessonType)) p.lessonType = 'حضوري';
    if (!txt(p.enrichment)) p.enrichment = 'إثراء: ' + t;
    if (!txt(p.activityName)) p.activityName = 'نشاط (' + t + ')';
    if (!txt(p.activityRequired)) p.activityRequired = txt(p.homework) || 'حل تدريبات الدرس في الكتاب (رقم الصفحة — رقم السؤال).';
    return p;
  }

  // تحويل جدول مدرستي (اليوم، الحصة، المادة، الفصل) إلى صفوف تحضير طقّة
  const ORD = ['اول', 'ثاني', 'ثالث', 'رابع', 'خامس', 'سادس'];
  function resolveGrade(cls, prefer) {
    const all = (typeof grades !== 'undefined' && Array.isArray(grades)) ? grades : [];
    const n = norm(cls);
    const o = ORD.find(x => n.startsWith(x));
    if (!o) return prefer || '';
    const cands = all.filter(g => norm(g).startsWith('ال' + o));
    if (!cands.length) return prefer || '';
    const pref = [prefer, ...(((typeof data !== 'undefined' && data.profile && data.profile.grades) || []))].filter(Boolean);
    const hitPref = cands.find(g => pref.includes(g));
    if (hitPref) return hitPref;
    // المرحلة من المرحلة المفضلة (ابتدائي/متوسط/ثانوي) إن وُجدت
    const stage = prefer && (/متوسط/.test(prefer) ? 'متوسط' : /ثانوي/.test(prefer) ? 'ثانوي' : 'ابتدائي');
    return (stage && cands.find(g => norm(g).includes(norm(stage)))) || cands.find(g => /الابتدائي/.test(g)) || cands[0];
  }
  function resolveSubject(grade, subj) {
    let list = [];
    try { list = typeof subjectsFor === 'function' ? subjectsFor(grade) : []; } catch (_) {}
    const n = norm(subj);
    const key = s => norm(s).split(' ').filter(w => w.length > 2 && w !== 'و').slice(0, 2).join(' ');
    return list.find(x => norm(x) === n) || list.find(x => n.includes(norm(x)) || norm(x).includes(n)) ||
      list.find(x => key(x) && key(x) === key(subj)) || list.find(x => key(x) && n.includes(key(x))) || '';
  }
  function mapSchedule(slots, prefer) {
    return (slots || []).map(s => {
      const grade = resolveGrade(s.cls, prefer);
      const subject = grade ? resolveSubject(grade, s.subject) : '';
      return { day: Math.max(0, Math.min(4, +s.day || 0)), period: Math.max(1, Math.min(8, +s.period || 1)), grade, subject: subject || txt(s.subject), matched: !!subject, cls: txt(s.cls), source: txt(s.subject) };
    }).sort((a, b) => a.day - b.day || a.period - b.period);
  }

  window.TQMF = Object.freeze({ build, group, M_TOOLS, M_STRATEGIES, mapSchedule });
})();
