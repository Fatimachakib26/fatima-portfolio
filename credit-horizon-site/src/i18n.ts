// Libellés de l'interface en français et en arabe (affichage de droite à gauche).
// Le contenu académique (registre, cours, rapport EMSI) reste en français : c'est la langue du projet.
export type Lang = "fr" | "ar";

const AR: Record<string, string> = {
  "Accueil": "الرئيسية", "Vue d'ensemble": "نظرة عامة", "Activités récentes": "النشاط الأخير",
  "Crédits": "القروض", "Synthèse de direction": "ملخص الإدارة", "Présentation du projet": "تقديم المشروع", "Mode soutenance": "وضع العرض", "Tableau de bord stratégique des risques": "لوحة القيادة الاستراتيجية للمخاطر", "Dossiers": "الملفات", "Nouveau dossier": "ملف جديد", "Dossiers clients": "ملفات العملاء", "Portefeuille": "المحفظة", "Repères de marché": "مؤشرات السوق",
  "Risques": "المخاطر", "Cartographie": "خريطة المخاطر", "Registre": "السجل", "Simulations": "المحاكاة",
  "Contrôle interne": "الرقابة الداخلية", "Contrôles": "الضوابط", "Anomalies": "الحالات الشاذة", "Recommandations": "التوصيات", "Gouvernance": "الحوكمة",
  "Apprentissage": "التعلّم", "Cours": "الدروس", "Quiz": "اختبار", "Assistant": "المساعد",
  "Paramètres": "الإعدادات", "Administration": "الإدارة",
  "Rechercher": "بحث", "Rechercher un risque, un dossier, une page…": "ابحث عن خطر أو ملف أو صفحة…", "Aide": "مساعدة", "Profil": "الملف الشخصي",
  "Réduire le menu": "طي القائمة", "Déployer le menu": "توسيع القائمة", "Ouvrir la navigation": "فتح القائمة",
  "Mode simplifié": "الوضع المبسّط", "Mode expert": "وضع الخبير", "Thème clair": "المظهر الفاتح", "Thème sombre": "المظهر الداكن", "Thème du système": "مظهر النظام",
  "Langue": "اللغة", "Thème": "المظهر", "Niveau d'utilisation": "مستوى الاستخدام",
  "Bonjour": "مرحباً", "Analyser un crédit": "تحليل قرض", "À traiter": "بحاجة إلى تدخل", "Actions rapides": "إجراءات سريعة",
  "Afficher les indicateurs détaillés": "عرض المؤشرات التفصيلية", "Aucun dossier ne nécessite d'intervention.": "لا يوجد ملف يحتاج إلى تدخل.",
  "Données de démonstration": "بيانات تجريبية", "Démo": "تجريبي", "Environnement de démonstration": "بيئة تجريبية",
  "Précédent": "السابق", "Suivant": "التالي", "Enregistrer": "حفظ", "Annuler": "إلغاء", "Fermer": "إغلاق", "Supprimer": "حذف", "Confirmer": "تأكيد",
  "Étape": "الخطوة", "sur": "من", "Brouillon enregistré sur cet appareil": "تم حفظ المسودة على هذا الجهاز",
  "Remplir avec un exemple": "ملء بمثال", "Retour à la liste": "العودة إلى القائمة",
  "Entreprise": "المقاولة", "Financement": "التمويل", "Finances": "المالية", "Pièces": "الوثائق", "Garanties": "الضمانات", "Vérification": "المراجعة",
  "Copie locale": "نسخة محلية", "Synchronisé avec l'équipe": "متزامن مع الفريق", "Hors ligne": "غير متصل",
  "Contenu académique en français": "المحتوى الأكاديمي باللغة الفرنسية",
  "Raccourcis clavier": "اختصارات لوحة المفاتيح", "À propos": "حول", "Comment utiliser Crédit Horizon": "كيفية استخدام Crédit Horizon", "Glossaire": "المصطلحات",
  "Aucun résultat.": "لا توجد نتائج.", "Pages": "الصفحات", "Lecture seule": "قراءة فقط",
};

let lang: Lang = "fr";
export const setLang = (l: Lang) => (lang = l);
export const getLang = () => lang;
/** Traduit un libellé d'interface ; renvoie le français si aucune traduction n'existe. */
export const t = (fr: string) => (lang === "ar" ? AR[fr] ?? fr : fr);
