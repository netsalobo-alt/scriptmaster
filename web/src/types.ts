export interface Segment {
  id: number;
  name: string;
  icon: string;
  color: string;
  position: number;
}

export interface Script {
  id: number;
  segmentId: number;
  title: string;
  category: string;
  objection: string | null;
  pain: string;
  trigger: string;
  body: string;
  tags: string[];
  favorite: boolean;
  uses: number;
  createdAt: string;
  updatedAt: string;
}

export interface CatalogItem {
  key: string;
  label: string;
  keywords: string;
}
export type Objection = CatalogItem;

export type Role = 'admin' | 'supervisor' | 'agent';

export interface User {
  id: number;
  name: string;
  email: string;
  role: Role;
  active: boolean;
  color: string;
  createdAt: string;
  lastLoginAt: string | null;
}

/** Variável de script: as do Omni ele preenche no envio; `auto` o ScriptMaster já preenche. */
export interface Variable {
  key: string;
  label: string;
  example: string;
  group: string;
  source: 'omni' | 'local';
  auto?: boolean;
}

export interface Catalog {
  categories: CatalogItem[];
  icons: string[];
  colors: string[];
  roles: { key: Role; label: string; description: string }[];
  variables: Variable[];
}

export interface AppData {
  segments: Segment[];
  scripts: Script[];
  objections: Objection[];
  settings: { companyName: string };
  me: User;
  catalog: Catalog;
}

export type SettingsTab = 'geral' | 'usuarios' | 'objecoes' | 'variaveis' | 'conta';

/** O que está no centro: tudo, favoritos, mais usados, um segmento ou as configurações. */
export type View =
  | { kind: 'all' }
  | { kind: 'favorites' }
  | { kind: 'top' }
  | { kind: 'segment'; id: number }
  | { kind: 'settings'; tab: SettingsTab };

export type ScriptDraft = Omit<Script, 'id' | 'favorite' | 'uses' | 'createdAt' | 'updatedAt'> & { id?: number };
