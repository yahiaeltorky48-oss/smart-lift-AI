
export type Language = 'en' | 'ar';

export type EquipmentType = 'elevator' | 'escalator' | '';

export type EquipmentCategory = 'elevator' | 'escalator';

export interface Message {
  role: 'user' | 'model';
  text: string;
}

export interface Translations {
  [key: string]: string | { [key: string]: string };
}

export interface KnowledgeFile {
  id: string;
  name: string;
  mimeType: string;
  data: string; // base64 encoded
  category: EquipmentCategory;
}

export interface User {
    name: string;
    email: string;
    picture: string;
}
