// Icônes Lucide (licence ISC), intégrées au fichier : aucune requête réseau.
import {
  House, LayoutDashboard, History, Landmark, FilePlus2, FolderOpen, Briefcase, ChartLine, ShieldAlert, Grid3x3, TableProperties,
  FlaskConical, ShieldCheck, TriangleAlert, ListChecks, Scale, GraduationCap, BookOpen, CircleHelp, Sparkles, Settings, Users, Search,
  ChevronLeft, ChevronRight, ChevronDown, PanelLeftClose, PanelLeftOpen, Plus, Download, ExternalLink, X, Menu, Check, Lock, Sun, Moon,
  Monitor, Languages, Info, ArrowRight, ArrowLeft, ArrowUpDown, Pencil, Trash2, Save, Wand2, CircleCheck, CircleAlert, CircleX, Clock,
  FileText, Building2, Wallet, Paperclip, ClipboardCheck, Keyboard, Gauge, Lightbulb, Send, RotateCcw, Upload, Eye, Layers, Brain,
  Activity, Target, ChartPie, User, Presentation, Play,
} from "lucide";

type Node = [string, Record<string, string | number>, Node[]?];
const SET: Record<string, any> = {
  home: House, dashboard: LayoutDashboard, history: History, bank: Landmark, filePlus: FilePlus2, folder: FolderOpen, briefcase: Briefcase,
  chart: ChartLine, risk: ShieldAlert, grid: Grid3x3, table: TableProperties, flask: FlaskConical, shield: ShieldCheck, alert: TriangleAlert,
  list: ListChecks, scale: Scale, learn: GraduationCap, book: BookOpen, help: CircleHelp, sparkles: Sparkles, settings: Settings, users: Users,
  search: Search, left: ChevronLeft, right: ChevronRight, down: ChevronDown, chevDown: ChevronDown, collapse: PanelLeftClose, expand: PanelLeftOpen, plus: Plus,
  download: Download, ext: ExternalLink, close: X, menu: Menu, check: Check, lock: Lock, sun: Sun, moon: Moon, monitor: Monitor,
  lang: Languages, info: Info, arrowR: ArrowRight, arrowL: ArrowLeft, sort: ArrowUpDown, edit: Pencil, trash: Trash2, save: Save, wand: Wand2,
  ok: CircleCheck, warn: CircleAlert, bad: CircleX, clock: Clock, file: FileText, building: Building2, wallet: Wallet, clip: Paperclip,
  clipboard: ClipboardCheck, keyboard: Keyboard, gauge: Gauge, bulb: Lightbulb, send: Send, reset: RotateCcw, upload: Upload, eye: Eye,
  layers: Layers, brain: Brain, activity: Activity, target: Target, pie: ChartPie, user: User, present: Presentation, play: Play,
};

const attrs = (a: Record<string, string | number>) => Object.entries(a).map(([k, v]) => `${k}="${v}"`).join(" ");
const draw = (nodes: Node[]): string => nodes.map(([tag, a, kids]) => `<${tag} ${attrs(a)}>${kids ? draw(kids) : ""}</${tag}>`).join("");
const cache: Record<string, string> = {};

/** Icône au trait, décorative (aria-hidden) : le libellé est toujours porté par le texte voisin. */
export function icon(name: string, cls = "") {
  const key = name + "|" + cls;
  if (cache[key]) return cache[key];
  const def = SET[name] ?? SET.info;
  const kids: Node[] = Array.isArray(def) && def[0] === "svg" ? def[2] : def;
  return (cache[key] = `<svg class="ic ${cls}" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true" focusable="false">${draw(kids)}</svg>`);
}
