export type NoteCategory = 'announcements' | 'rules' | 'activities' | 'other';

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

interface TableDefinition<Row, Insert, Update> {
  Row: Row;
  Insert: Insert;
  Update: Update;
  Relationships: [];
}

export interface Database {
  public: {
    Tables: {
      club_notes: TableDefinition<
        ClubNote,
        Omit<ClubNote, 'id' | 'created_at'> & { id?: string; created_at?: string },
        Partial<Omit<ClubNote, 'id'>>
      >;
      club_schedules: TableDefinition<
        ClubSchedule,
        Omit<ClubSchedule, 'id' | 'created_at' | 'notified_1d' | 'notified_1h'> & {
          id?: string;
          created_at?: string;
          notified_1d?: boolean;
          notified_1h?: boolean;
        },
        Partial<Omit<ClubSchedule, 'id'>>
      >;
    };
    Views: { [_ in never]: never };
    Functions: { [_ in never]: never };
    Enums: { [_ in never]: never };
    CompositeTypes: { [_ in never]: never };
  };
}
