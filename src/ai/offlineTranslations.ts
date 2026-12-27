import type { AnalysisResult, LanguageCode, TranslatedBundle } from '../types/analysis';

/**
 * Curated high-accuracy plain-language translations for domain protections and UI headings.
 * Used as an immediate structured fallback if an on-device MarianMT ONNX model cannot download
 * (e.g. offline mode or restricted network).
 */
interface LocalizedRuleCopy {
  title: string;
  plainExplanation: string;
  recommendedAction: string;
}

const RULE_TRANSLATIONS: Record<Exclude<LanguageCode, 'en'>, Record<string, LocalizedRuleCopy>> = {
  es: {
    'med-no-surprises-oon': {
      title: 'Posible factura sorpresa ilegal fuera de la red',
      plainExplanation:
        'Recibiste atención de emergencia o anestesiología de un médico fuera de la red en un hospital dentro de tu red. La ley federal prohíbe cobrarte más que tu copago o deducible habitual dentro de la red.',
      recommendedAction:
        'Impugna este cargo por escrito citando la Ley No Surprises (42 U.S.C. § 300gg-111) y exige reprocesarlo como servicio dentro de la red.',
    },
    'med-duplicate-cpt': {
      title: 'Cargo duplicado detectado en código CPT',
      plainExplanation:
        'El mismo código médico (CPT) aparece cobrado dos veces para la misma visita sin justificación distinta. Los cobros duplicados son errores comunes que el hospital debe eliminar.',
      recommendedAction:
        'Solicita una factura detallada UB-04 con códigos CPT y exige anular el cargo duplicado.',
    },
    'med-unbundled-labs': {
      title: 'Cobro duplicado de análisis de laboratorio (CMP + BMP)',
      plainExplanation:
        'El Panel Metabólico Completo (CPT 80053) ya incluye las pruebas del Panel Metabólico Básico (CPT 80048). Cobrar ambos por la misma muestra está prohibido por las reglas NCCI.',
      recommendedAction:
        'Exige eliminar el cargo redundante de CPT 80048 citando las reglas de agrupación CMS NCCI.',
    },
    'med-facility-fee': {
      title: 'Cargo de instalación hospitalaria sin desglose',
      plainExplanation:
        'El hospital agregó una tarifa general de instalación sin detallar suministros ni avisar el costo por escrito. A menudo puede reducirse o eliminarse al pedir desglose.',
      recommendedAction:
        'Pide un desglose completo con códigos de ingresos y solicita la condonación si no hubo aviso previo.',
    },
    'med-collections-threat': {
      title: 'Amenaza prematura de cobranza antes de 120 días',
      plainExplanation:
        'Los hospitales sin fines de lucro no pueden enviar cuentas a cobranzas ni afectar tu crédito durante al menos 120 días tras la primera factura. Una disputa escrita congela el proceso.',
      recommendedAction:
        'Envía tu carta de disputa de inmediato para poner la cuenta en pausa documentada.',
    },
    'med-charity-care-501r': {
      title: 'Derecho a Asistencia Financiera (Charity Care 501(r))',
      plainExplanation:
        'Como hospital sin fines de lucro, está obligado por ley a ofrecer descuentos o atención gratuita a hogares elegibles, incluso con seguro médico. Tienes 240 días para solicitarla.',
      recommendedAction:
        'Solicita hoy el formulario de Política de Asistencia Financiera (FAP) para reducir cualquier saldo restante.',
    },
    'lease-habitability-waiver': {
      title: 'Renuncia ilegal a reparaciones y habitabilidad',
      plainExplanation:
        'Un propietario no puede obligarte a renunciar a una vivienda segura con calefacción, plomería y reparaciones básicas. Las cláusulas "tal cual" (as-is) son nulas por ley.',
      recommendedAction:
        'Objeta esta cláusula por escrito y documenta cualquier defecto con fotos fechadas.',
    },
    'lease-unlawful-entry': {
      title: 'Entrada ilegal del propietario sin aviso previo',
      plainExplanation:
        'Salvo emergencias reales, la ley exige aviso previo por escrito (generalmente 24 a 48 horas) antes de entrar a tu vivienda.',
      recommendedAction:
        'Exige una enmienda escrita que garantice al menos 24–48 horas de aviso previo.',
    },
    'lease-nonrefundable-deposit': {
      title: 'Depósito de seguridad "no reembolsable" ilegal',
      plainExplanation:
        'Un depósito de seguridad debe devolverse salvo daños reales más allá del desgaste normal. Declararlo automáticamente no reembolsable viola las leyes estatales.',
      recommendedAction:
        'Exige confirmación escrita de reembolso según ley y fotografía la unidad al entrar y salir.',
    },
    'lease-punitive-late-fee': {
      title: 'Recargo por mora excesivo o ilegal',
      plainExplanation:
        'La mayoría de las leyes limitan el recargo por mora al 4%–5% del alquiler tras un periodo de gracia. Cobrar 18% más recargos diarios es abusivo e inaplicable.',
      recommendedAction:
        'Impugna el recargo y pide ajustarlo al límite legal estatal.',
    },
    'lease-defective-eviction-notice': {
      title: 'Aviso de desalojo defectuoso y amenaza ilegal de cierre',
      plainExplanation:
        'Ningún propietario puede cambiar cerraduras ni cortar servicios sin una orden judicial de desalojo. Esto constituye un desalojo ilegal.',
      recommendedAction:
        'No abandones la vivienda por una amenaza informal; contacta a Asistencia Legal (Legal Aid) de inmediato.',
    },
    'lease-unilateral-attorney-fees': {
      title: 'Cláusula unilateral de honorarios legales',
      plainExplanation:
        'Obligar al inquilino a pagar los abogados del propietario incluso si gana el inquilino suele ser ilegal o automáticamente recíproco.',
      recommendedAction:
        'Solicita eliminar esta cláusula o limitarla solo a lo que ordene un juez.',
    },
    'civic-vague-medical-necessity': {
      title: 'Denegación genérica sin criterios clínicos ni legales',
      plainExplanation:
        'Las agencias públicas y aseguradoras deben explicar las razones exactas, reglas y pruebas usadas para negar cobertura. Una carta genérica viola el debido proceso.',
      recommendedAction:
        'Solicita por escrito tu expediente completo y los criterios clínicos exactos aplicados.',
    },
    'civic-urgent-appeal-deadline': {
      title: 'Plazo urgente para solicitar Audiencia Imparcial',
      plainExplanation:
        'Tienes un plazo estricto (a menudo 30 días desde la fecha de correo) para apelar. Enviar una carta breve de apelación protege tus derechos.',
      recommendedAction:
        'Presenta hoy tu solicitud escrita de Audiencia Imparcial y guarda comprobante con fecha.',
    },
    'civic-aid-paid-pending': {
      title: 'Derecho a mantener beneficios durante la apelación',
      plainExplanation:
        'Si solicitas tu Audiencia Imparcial antes de la fecha de terminación (o en 10 días), Medicaid debe mantener tu cobertura activa hasta la decisión final.',
      recommendedAction:
        'Escribe expresamente "Solicito continuación de beneficios (Aid Paid Pending)" en tu apelación.',
    },
    'civic-verification-trap': {
      title: 'Exigencia abusiva de documentos duplicados o notariados',
      plainExplanation:
        'La agencia no puede cerrar tu caso si un empleador no coopera o si ya entregaste comprobantes equivalentes. Tienes derecho a entregar pruebas alternativas.',
      recommendedAction:
        'Envía comprobantes alternativos y pide asistencia escrita a tu trabajador social.',
    },
  },
  ar: {
    'med-no-surprises-oon': {
      title: 'احتمال فاتورة طوارئ مخالفة للقانون (خارج الشبكة)',
      plainExplanation:
        'تلقيت رعاية طارئة أو تخديرًا من طبيب خارج الشبكة داخل مستشفى ضمن شبكتك التأمينية. يمنع القانون الفيدرالي (No Surprises Act) مطالبتك بأكثر من نسبة التحمل المعتادة داخل الشبكة.',
      recommendedAction:
        'قدّم اعتراضًا كتابيًا بالاستناد إلى قانون No Surprises (42 U.S.C. § 300gg-111) واطلب إعادة معالجة البند بالسعر داخل الشبكة.',
    },
    'med-duplicate-cpt': {
      title: 'تم رصد رسوم مكررة لنفس رمز الإجراء الطبي (CPT)',
      plainExplanation:
        'تكرر احتساب نفس الرمز الطبي مرتين في نفس الزيارة دون مبرر طبي منفصل. تُعد الرسوم المكررة من أكثر أخطاء الفوترة شيوعًا ويجب إلغاؤها.',
      recommendedAction:
        'اطلب فاتورة مفصلة (UB-04) برموز CPT واطلب حذف البند المكرر فورًا.',
    },
    'med-unbundled-labs': {
      title: 'رسوم فحوصات مخبرية متداخلة وغير قانونية (CMP + BMP)',
      plainExplanation:
        'يشمل فحص الأيض الشامل (CPT 80053) جميع تحاليل الفحص الأساسي (CPT 80048). احتسابهما معًا من نفس العينة مخالف لقواعد CMS NCCI.',
      recommendedAction:
        'اطلب إلغاء رسوم CPT 80048 المتداخلة فورًا.',
    },
    'med-facility-fee': {
      title: 'رسوم منشأة طبية غير موضحة التفاصيل',
      plainExplanation:
        'أضاف المستشفى رسوم منشأة عامة دون تفصيل الخدمات أو إشعار مسبق مكتوب. غالبًا يمكن تخفيضها أو إلغاؤها عند الاعتراض.',
      recommendedAction:
        'اطلب كشفًا تفصيليًا يبرر رسوم المنشأة واطلب إعفاءك منها لغياب الإشعار المسبق.',
    },
    'med-collections-threat': {
      title: 'تهديد مبكر بالتحصيل قبل مهلة 120 يومًا القانونية',
      plainExplanation:
        'لا يحق للمستشفيات غير الربحية إحالة فاتورتك لشركات التحصيل أو الإبلاغ الائتماني قبل مرور 120 يومًا. تقديم اعتراض كتابي يوقف الإجراءات.',
      recommendedAction:
        'أرسل خطاب الاعتراض المكتوب اليوم لتجميد الحساب ومنع التحصيل المبكر.',
    },
    'med-charity-care-501r': {
      title: 'أهلية برنامج المساعدة المالية الخيرية (IRS 501(r))',
      plainExplanation:
        'يلتزم المستشفى غير الربحي قانونًا بتقديم رعاية مجانية أو مخفضة للأسر المؤهلة حتى مع وجود تأمين صحي، ولديك 240 يومًا للتقديم.',
      recommendedAction:
        'اطلب نموذج سياسة المساعدة المالية (FAP) لتخفيض أي رصيد متبقٍ.',
    },
    'lease-habitability-waiver': {
      title: 'شرط باطل للتنازل عن الصيانة وصلاحية السكن',
      plainExplanation:
        'لا يجوز للمالك إجبارك على التنازل عن حقك في سكن صالح وآمن (تدفئة، سباكة، إصلاحات أساسية). شروط قبول الشقة "كما هي" غير قانونية.',
      recommendedAction:
        'اعترض كتابيًا على هذا البند ووثّق أي أعطال بالصور والتاريخ.',
    },
    'lease-unlawful-entry': {
      title: 'بند غير قانوني لدخول المالك دون إشعار مسبق',
      plainExplanation:
        'باستثناء حالات الطوارئ الحقيقية، يلزم القانون المالك بتقديم إشعار كتابي مسبق (عادة 24 إلى 48 ساعة) قبل دخول الشقة.',
      recommendedAction:
        'اطلب ملحقًا مكتوبًا يشترط إشعارًا مسبقًا لا يقل عن 24–48 ساعة.',
    },
    'lease-nonrefundable-deposit': {
      title: 'مصادرة غير قانونية لتأمين السكن',
      plainExplanation:
        'تأمين السكن يُحتفظ به فقط للأضرار الفعلية التي تتجاوز الاستهلاك المعتاد. وصفه بأنه "غير قابل للاسترداد" يخالف قوانين الإيجار.',
      recommendedAction:
        'اطلب تأكيدًا مكتوبًا بإعادة التأمين وفق القانون وصوّر الشقة عند الاستلام والتسليم.',
    },
    'lease-punitive-late-fee': {
      title: 'غرامة تأخير مبالغ فيها وغير قانونية',
      plainExplanation:
        'تحدد القوانين عادة غرامات التأخير بـ 4%–5% بعد فترة سماح. فرض 18% مع غرامات يومية مركبة يُعد شرطًا تعسفيًا.',
      recommendedAction:
        'اعترض على الغرامة واطلب تقليصها للحد القانوني المسموح.',
    },
    'lease-defective-eviction-notice': {
      title: 'إخطار إخلاء معيب وتهديد غير قانوني بتغيير الأقفال',
      plainExplanation:
        'يُحظر تمامًا على المالك تغيير الأقفال أو قطع المرافق دون حكم قضائي بالإخلاء.',
      recommendedAction:
        'لا تغادر المسكن بسبب تهديد غير قضائي؛ تواصل فورًا مع مكتب المساعدة القانونية.',
    },
    'lease-unilateral-attorney-fees': {
      title: 'شرط مجحف لتحميل المستأجر أتعاب المحاماة دائمًا',
      plainExplanation:
        'إلزام المستأجر بدفع أتعاب محامي المالك حتى لو كسب المستأجر القضية يُعد غير قانوني في معظم الولايات.',
      recommendedAction:
        'اطلب حذف هذا البند أو قصره على ما تقرره المحكمة للطرف الفائز.',
    },
    'civic-vague-medical-necessity': {
      title: 'رفض عام يفتقر للمعايير الطبية والقانونية المطلوبة',
      plainExplanation:
        'يجب على الجهة الحكومية أو التأمينية توضيح الأسباب الفردية والسياسة المحددة وراء الرفض. الإشعارات العامة قابلة للطعن.',
      recommendedAction:
        'اطلب كتابيًا ملفك الكامل والمعايير السريرية المطبقة في قرار الرفض.',
    },
    'civic-urgent-appeal-deadline': {
      title: 'موعد نهائي عاجل لطلب جلسة استماع عادلة',
      plainExplanation:
        'تفويت مهلة الاستئناف قد يغلق ملفك نهائيًا. تقديم طلب كتابي مختصر قبل الموعد يحفظ حقك القانوني.',
      recommendedAction:
        'قدّم طلب جلسة الاستماع العادلة كتابيًا اليوم واحتفظ بإيصال مؤرخ.',
    },
    'civic-aid-paid-pending': {
      title: 'حقك في استمرار المزايا أثناء نظر الطعن',
      plainExplanation:
        'إذا قدمت طلب الاستئناف قبل تاريخ الإيقاف (خلال 10 أيام)، يجب استمرار تغطية Medicaid دون انقطاع حتى صدور القرار النهائي.',
      recommendedAction:
        'اكتب صراحة في طلبك: "أطلب استمرار المزايا أثناء الاستئناف (Aid Paid Pending)".',
    },
    'civic-verification-trap': {
      title: 'مطالبة تعسفية بمستندات مكررة أو موثقة',
      plainExplanation:
        'لا يجوز إغلاق ملفك لعدم تعاون جهة العمل أو لطلب مستندات مكررة سبق تقديمها. يحق لك تقديم بدائل معقولة.',
      recommendedAction:
        'قدّم مستندات بديلة واطلب مساعدة كتابية من الأخصائي الاجتماعي.',
    },
  },
  fr: {
    'med-no-surprises-oon': {
      title: 'Facturation surprise hors réseau potentiellement illégale',
      plainExplanation:
        'Vous avez reçu des soins d’urgence ou d’anesthésie d’un praticien hors réseau dans un hôpital conventionné. La loi fédérale No Surprises Act interdit de vous facturer au-delà de votre reste à charge habituel.',
      recommendedAction:
        'Contestez ces frais par écrit en citant le No Surprises Act (42 U.S.C. § 300gg-111).',
    },
    'med-duplicate-cpt': {
      title: 'Double facturation détectée sur un code CPT',
      plainExplanation:
        'Le même acte médical (code CPT) est facturé deux fois pour la même visite sans justification distincte. Demandez son annulation immédiate.',
      recommendedAction:
        'Exigez une facture détaillée UB-04 et la suppression de la ligne en double.',
    },
    'med-unbundled-labs': {
      title: 'Analyses de laboratoire facturées en doublon (CMP + BMP)',
      plainExplanation:
        'Le bilan métabolique complet (CPT 80053) inclut déjà le bilan de base (CPT 80048). Facturer les deux pour un même prélèvement est interdit.',
      recommendedAction:
        'Demandez le retrait du code redondant CPT 80048 selon les règles CMS NCCI.',
    },
    'med-facility-fee': {
      title: 'Frais d’établissement hospitalier non justifiés',
      plainExplanation:
        'Des frais généraux d’établissement ont été ajoutés sans détail ni avis préalable écrit. Ils peuvent souvent être contestés ou réduits.',
      recommendedAction:
        'Demandez le détail complet des codes et la remise de ces frais.',
    },
    'med-collections-threat': {
      title: 'Menace de recouvrement avant le délai légal de 120 jours',
      plainExplanation:
        'Un hôpital à but non lucratif ne peut pas transmettre une facture au recouvrement avant 120 jours. Une contestation écrite suspend la procédure.',
      recommendedAction:
        'Envoyez votre lettre de contestation dès aujourd’hui pour bloquer le recouvrement.',
    },
    'med-charity-care-501r': {
      title: 'Droit à l’aide financière hospitalière (IRS 501(r))',
      plainExplanation:
        'En tant qu’hôpital à but non lucratif, cet établissement doit proposer des remises ou soins gratuits aux foyers éligibles pendant 240 jours.',
      recommendedAction:
        'Demandez le formulaire d’aide financière (FAP) pour réduire le solde restant.',
    },
    'lease-habitability-waiver': {
      title: 'Renonciation illégale à la décence et aux réparations',
      plainExplanation:
        'Un propriétaire ne peut pas vous faire renoncer à un logement décent et aux réparations essentielles. Une clause « en l’état » est nulle.',
      recommendedAction:
        'Contestez cette clause par écrit et documentez les défauts avec photos datées.',
    },
    'lease-unlawful-entry': {
      title: 'Entrée du propriétaire sans préavis illégale',
      plainExplanation:
        'Hors urgence grave, la loi impose un préavis écrit (généralement 24 à 48 h) avant toute entrée dans le logement.',
      recommendedAction:
        'Exigez un avenant écrit garantissant un préavis minimum de 24 à 48 heures.',
    },
    'lease-nonrefundable-deposit': {
      title: 'Dépôt de garantie « non remboursable » illégal',
      plainExplanation:
        'Un dépôt de garantie ne peut être retenu que pour des dégradations dépassant l’usure normale.',
      recommendedAction:
        'Exigez confirmation écrite de son caractère remboursable et photographiez les lieux.',
    },
    'lease-punitive-late-fee': {
      title: 'Pénalité de retard excessive',
      plainExplanation:
        'La plupart des lois plafonnent les frais de retard à 4–5 % après un délai de grâce. Une pénalité de 18 % est abusive.',
      recommendedAction:
        'Contestez ce taux et demandez son alignement sur le plafond légal.',
    },
    'lease-defective-eviction-notice': {
      title: 'Avis d’expulsion irrégulier et menace de changement de serrure',
      plainExplanation:
        'Un propriétaire ne peut jamais changer les serrures ni couper l’eau ou l’électricité sans décision judiciaire.',
      recommendedAction:
        'Ne quittez pas le logement sur simple menace ; contactez immédiatement l’aide juridique.',
    },
    'lease-unilateral-attorney-fees': {
      title: 'Clause unilatérale de frais d’avocat',
      plainExplanation:
        'Faire payer les frais d’avocat du bailleur même si le locataire gagne est interdit dans de nombreuses juridictions.',
      recommendedAction:
        'Demandez la suppression de cette clause ou son caractère réciproque.',
    },
    'civic-vague-medical-necessity': {
      title: 'Refus générique sans critères cliniques précis',
      plainExplanation:
        'L’administration doit exposer les motifs individuels et la règle exacte justifiant le refus. Un motif vague est contestable.',
      recommendedAction:
        'Demandez par écrit votre dossier complet et les critères exacts appliqués.',
    },
    'civic-urgent-appeal-deadline': {
      title: 'Délai urgent pour demander une audience équitable',
      plainExplanation:
        'Le non-respect du délai de recours peut fermer votre dossier définitivement.',
      recommendedAction:
        'Déposez immédiatement votre demande écrite de recours et conservez la preuve d’envoi.',
    },
    'civic-aid-paid-pending': {
      title: 'Maintien des prestations pendant le recours',
      plainExplanation:
        'En faisant appel avant la date d’arrêt (sous 10 jours), vos droits Medicaid doivent rester actifs jusqu’à la décision finale.',
      recommendedAction:
        'Mentionnez expressément « Maintien des prestations (Aid Paid Pending) » dans votre appel.',
    },
    'civic-verification-trap': {
      title: 'Demande abusive de justificatifs notariés ou en double',
      plainExplanation:
        'Votre dossier ne peut être clos si un employeur ne coopère pas ou si vous avez déjà fourni des preuves équivalentes.',
      recommendedAction:
        'Fournissez des justificatifs alternatifs et demandez l’aide écrite de votre conseiller.',
    },
  },
  zh: {
    'med-no-surprises-oon': {
      title: '疑似违法的网外医疗意外账单',
      plainExplanation:
        '您在医保网内医院接受了急诊或麻醉等网外医生服务。根据联邦《无意外账单法案》，医院不得向您收取高于网内常规自付额的差价。',
      recommendedAction:
        '援引《无意外账单法案》(42 U.S.C. § 300gg-111) 提交书面申诉，要求按网内标准重新核算。',
    },
    'med-duplicate-cpt': {
      title: '检测到重复的 CPT 医疗编码收费',
      plainExplanation:
        '同一次就诊中同一 CPT 编码被重复计费两次，且无独立医疗修饰码说明。重复计费属于常见账单错误，应立即撤销。',
      recommendedAction:
        '要求医院提供含 CPT 编码的 UB-04 明细账单，并删除重复收费项目。',
    },
    'med-unbundled-labs': {
      title: '重复拆分的化验组合收费 (CMP + BMP)',
      plainExplanation:
        '综合代谢全套 (CPT 80053) 已包含基础代谢组合 (CPT 80048) 的全部项目。同一次采血同时收取两项费用违反 CMS NCCI 规定。',
      recommendedAction:
        '援引 CMS NCCI 合并计费规则，要求移除重复的 CPT 80048 收费。',
    },
    'med-facility-fee': {
      title: '未提供明细的医院设施附加费',
      plainExplanation:
        '医院在医生诊费之外加收了笼统的“设施费”，既未列出具体耗材也未事先书面告知。要求明细通常可减免此项费用。',
      recommendedAction:
        '要求提供设施费明细及事前知情同意证明，否则申请减免。',
    },
    'med-collections-threat': {
      title: '违反 120 天保护期的过早催收威胁',
      plainExplanation:
        '非营利医院在首张账单发出后至少 120 天内不得将账户移交催收公司或上报征信。提交书面异议后必须暂停催收。',
      recommendedAction:
        '立即发送书面账单异议信，锁定账户并阻止提前催收。',
    },
    'med-charity-care-501r': {
      title: '非营利医院财务援助减免资格 (IRS 501(r))',
      plainExplanation:
        '非营利医院依法必须为符合条件的家庭提供免费或阶梯折扣医疗（即使有医保也可申请），申请期长达 240 天。',
      recommendedAction:
        '立即索取医院财务援助政策 (FAP) 申请表，减免剩余合规余额。',
    },
    'lease-habitability-waiver': {
      title: '违法的“免除维修与适居义务”条款',
      plainExplanation:
        '房东不能要求租客放弃供暖、管道、除霉等基本适居权利。一揽子“按现状承租”免责条款在法律上通常无效。',
      recommendedAction:
        '书面反对该条款，并拍照留存任何房屋损坏日期记录。',
    },
    'lease-unlawful-entry': {
      title: '违法的“零通知随时入室”条款',
      plainExplanation:
        '除真正紧急情况外，法律要求房东入室前必须提前书面通知（通常为 24 至 48 小时）。',
      recommendedAction:
        '要求签署书面补充协议，明确非紧急情况须提前 24–48 小时通知。',
    },
    'lease-nonrefundable-deposit': {
      title: '违法的“押金自动不退”条款',
      plainExplanation:
        '房屋押金依法仅用于抵扣欠租或超出正常磨损的损坏，直接规定“不予退还”违反各州押金法规。',
      recommendedAction:
        '书面要求确认押金依法退还，并在入住和退房时拍照留证。',
    },
    'lease-punitive-late-fee': {
      title: '过高的惩罚性滞纳金条款',
      plainExplanation:
        '多数地区规定租金滞纳金上限为月租的 4%–5% 且须有宽限期，18% 附加按日复利通常属于无效惩罚条款。',
      recommendedAction:
        '提出书面异议，要求将滞纳金调整至法定上限以内。',
    },
    'lease-defective-eviction-notice': {
      title: '程序违规的驱逐通知与非法换锁威胁',
      plainExplanation:
        '未经法院驱逐令，房东绝对无权擅自换锁或断水断电，这属于违法自助驱逐。',
      recommendedAction:
        '切勿仅凭口头或违规通知搬离，请立即联系当地法律援助机构。',
    },
    'lease-unilateral-attorney-fees': {
      title: '单方面转嫁律师费的不公平条款',
      plainExplanation:
        '要求租客无论胜诉与否都承担房东律师费的条款在多数州无效或被法律强制转为双向对等。',
      recommendedAction:
        '要求删除该条款，或仅限于法院判给胜诉方的合理费用。',
    },
    'civic-vague-medical-necessity': {
      title: '缺乏具体医疗/政策依据的模板化拒批通知',
      plainExplanation:
        '公共福利机构和保险公司必须说明拒批的具体事实依据与条款标准。笼统的模板拒绝违反正当程序。',
      recommendedAction:
        '书面要求调取完整案件档案及评审所依据的具体临床标准。',
    },
    'civic-urgent-appeal-deadline': {
      title: '紧迫的行政公正听证申诉截止期',
      plainExplanation:
        '错过申诉窗口可能导致案件永久关闭。在截止前提交简短书面听证申请即可保全权利。',
      recommendedAction:
        '立即提交书面公正听证申诉，并保留带时间戳的回执。',
    },
    'civic-aid-paid-pending': {
      title: '申诉期间保留现有福利的权利 (Aid Paid Pending)',
      plainExplanation:
        '只要在福利终止生效日前（通常 10 天内）提交听证申请，机构依法必须在裁决前继续维持您的医保福利。',
      recommendedAction:
        '在申诉信中明确写明“申请在申诉审理期间继续保留当前福利 (Aid Paid Pending)”。',
    },
    'civic-verification-trap': {
      title: '不合理的重复或公证材料核验要求',
      plainExplanation:
        '联邦规定禁止因雇主不配合或要求重复提交已有证明而自动关闭福利案件，您有权提交合理替代证明。',
      recommendedAction:
        '提交工资单或签署声明等替代材料，并书面请求社工协助核验。',
    },
  },
};

const SUMMARY_TEMPLATES: Record<
  Exclude<LanguageCode, 'en'>,
  {
    medical: (flags: number, usd: number) => string;
    lease: (flags: number) => string;
    civic: (flags: number, days?: number) => string;
    finalActionTitle: string;
    finalActionDetail: string;
  }
> = {
  es: {
    medical: (flags, usd) =>
      `Se detectaron ${flags} alertas importantes en esta factura médica, incluyendo aproximadamente $${usd.toLocaleString('en-US')} en cargos potencialmente disputables que puedes impugnar por escrito.`,
    lease: (flags) =>
      `Se identificaron ${flags} cláusulas problemáticas o ilegales en este contrato y aviso, incluyendo términos que vulneran derechos básicos del inquilino.`,
    civic: (flags, days) =>
      `Se detectaron ${flags} fallas procesales y derechos clave en esta carta de beneficios${days ? ` con un plazo crítico de ${days} días para actuar` : ''}.`,
    finalActionTitle: 'Envía tu carta formal y guarda comprobante',
    finalActionDetail:
      'Revisa la pestaña Carta de Disputa, confirma tus datos y envíala por correo certificado o portal oficial guardando captura con fecha.',
  },
  ar: {
    medical: (flags, usd) =>
      `تم رصد ${flags} ملاحظات مهمة في هذه الفاتورة الطبية، بما في ذلك نحو $${usd.toLocaleString('en-US')} من الرسوم القابلة للاعتراض القانوني.`,
    lease: (flags) =>
      `تم اكتشاف ${flags} بنود غير قانونية أو مجحفة في عقد الإيجار والإخطار المرفق تتعارض مع حقوق المستأجر القانونية.`,
    civic: (flags, days) =>
      `تم تحديد ${flags} مشكلات إجرائية وحقوق أساسية في إشعار المزايا هذا${days ? ` مع مهلة عاجلة مدتها ${days} أيام` : ''}.`,
    finalActionTitle: 'أرسل خطاب الاعتراض المكتوب واحتفظ بالإيصال',
    finalActionDetail:
      'افتح تبويب خطاب الاعتراض وتأكد من بياناتك ثم أرسله عبر البريد المسجل أو البوابة الإلكترونية مع حفظ إثبات الإرسال.',
  },
  fr: {
    medical: (flags, usd) =>
      `${flags} anomalies majeures détectées sur cette facture médicale, dont environ $${usd.toLocaleString('en-US')} de frais potentiellement contestables par écrit.`,
    lease: (flags) =>
      `${flags} clauses abusives ou illégales identifiées dans ce bail et cet avis, portant atteinte aux droits fondamentaux du locataire.`,
    civic: (flags, days) =>
      `${flags} vices de procédure et droits essentiels repérés dans cette décision${days ? ` avec un délai critique de ${days} jours` : ''}.`,
    finalActionTitle: 'Envoyez votre lettre formelle avec preuve de dépôt',
    finalActionDetail:
      'Ouvrez l’onglet Lettre de Contestation, vérifiez vos coordonnées et envoyez-la en recommandé ou via le portail officiel.',
  },
  zh: {
    medical: (flags, usd) =>
      `在此医疗账单中检测到 ${flags} 项重点风险或权益提示，包含约 $${usd.toLocaleString('en-US')} 可书面申诉减免的争议费用。`,
    lease: (flags) =>
      `在此租约及通知中识别出 ${flags} 项涉嫌违法或不公平的条款，涉及多项受法律保护的租客基本权益。`,
    civic: (flags, days) =>
      `在此福利通知中发现 ${flags} 项程序问题与关键申诉权利${days ? `，且包含 ${days} 天的紧急截止期限` : ''}。`,
    finalActionTitle: '提交书面申诉信并保留送达凭证',
    finalActionDetail:
      '前往“申诉信生成”标签页核对个人信息，通过挂号信或官方门户提交并截图保存时间戳回执。',
  },
};

export function buildStructuredFallbackTranslation(
  analysis: AnalysisResult,
  language: Exclude<LanguageCode, 'en'>
): TranslatedBundle {
  const dict = RULE_TRANSLATIONS[language];
  const tpl = SUMMARY_TEMPLATES[language];

  const summaryHeadline =
    analysis.domain === 'medical'
      ? tpl.medical(analysis.flags.length, analysis.totalDisputableUsd)
      : analysis.domain === 'lease'
        ? tpl.lease(analysis.flags.length)
        : tpl.civic(analysis.flags.length, analysis.urgentDeadlineDays);

  const flagsMap: TranslatedBundle['flags'] = {};
  const summaryBullets: string[] = [];

  for (const flag of analysis.flags) {
    const localized = dict[flag.ruleId];
    if (localized) {
      flagsMap[flag.id] = localized;
      if (summaryBullets.length < 4) {
        summaryBullets.push(`${localized.title}: ${localized.plainExplanation}`);
      }
    } else {
      flagsMap[flag.id] = {
        title: flag.title,
        plainExplanation: flag.plainExplanation,
        recommendedAction: flag.recommendedAction,
      };
    }
  }

  const actionsMap: TranslatedBundle['actions'] = {};
  for (const action of analysis.actions) {
    const matchingFlag = analysis.flags.find((f) => `action-${f.id}` === action.id);
    if (matchingFlag && dict[matchingFlag.ruleId]) {
      actionsMap[action.id] = {
        title: dict[matchingFlag.ruleId].title,
        detail: dict[matchingFlag.ruleId].recommendedAction,
      };
    } else if (action.id === 'action-submit-written') {
      actionsMap[action.id] = {
        title: tpl.finalActionTitle,
        detail: tpl.finalActionDetail,
      };
    } else {
      actionsMap[action.id] = { title: action.title, detail: action.detail };
    }
  }

  return {
    language,
    method: 'structured-offline',
    modelId: `ClearRights Curated ${language.toUpperCase()} Pack (On-Device)`,
    summaryHeadline,
    summaryBullets: summaryBullets.length > 0 ? summaryBullets : analysis.summaryBullets,
    flags: flagsMap,
    actions: actionsMap,
  };
}
