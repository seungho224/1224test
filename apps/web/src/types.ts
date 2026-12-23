export const noteCategories = [
  { value: 'announcements', label: '공지사항' },
  { value: 'rules', label: '회칙' },
  { value: 'activities', label: '활동자료' },
  { value: 'other', label: '기타' },
] as const;

export type NoteCategory = (typeof noteCategories)[number]['value'];

export type ClubNote = {
  id: string;
  category: NoteCategory;
  title: string;
  content: string;
  author_id: string;
  author_name: string;
  created_at: string;
};

export type ClubSchedule = {
  id: string;
  title: string;
  starts_at: string;
  location: string;
  description: string;
  created_by: string;
  created_by_name: string;
  notified_1d: boolean;
  notified_1h: boolean;
  created_at: string;
};

export type Database = {
  public: {
    Tables: {
      club_notes: {
        Row: ClubNote;
        Insert: Omit<ClubNote, 'id' | 'created_at'> & {
          id?: string;
          created_at?: string;
        };
        Update: Partial<Omit<ClubNote, 'id'>>;
        Relationships: [];
      };
      club_schedules: {
        Row: ClubSchedule;
        Insert: Omit<ClubSchedule, 'id' | 'created_at' | 'notified_1d' | 'notified_1h'> & {
          id?: string;
          created_at?: string;
          notified_1d?: boolean;
          notified_1h?: boolean;
        };
        Update: Partial<Omit<ClubSchedule, 'id'>>;
        Relationships: [];
      };
    };
    Views: { [_ in never]: never };
    Functions: { [_ in never]: never };
    Enums: { [_ in never]: never };
    CompositeTypes: { [_ in never]: never };
  };
};

export type ImmediateNotice =
  | {
      kind: 'note';
      title: string;
      category: string;
      content: string;
      authorName: string;
    }
  | {
      kind: 'schedule';
      title: string;
      startsAt: string;
      location: string;
      description: string;
    };
