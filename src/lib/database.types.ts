export interface Database {
  public: {
    Tables: {
      users: {
        Row: {
          id: string
          phone: string
          name: string
          address: string
          lat: number
          lng: number
          avatar_url: string | null
          created_at: string
        }
        Insert: {
          id?: string
          phone: string
          name: string
          address: string
          lat: number
          lng: number
          avatar_url?: string | null
          created_at?: string
        }
        Update: {
          id?: string
          phone?: string
          name?: string
          address?: string
          lat?: number
          lng?: number
          avatar_url?: string | null
          created_at?: string
        }
      }
      items: {
        Row: {
          id: string
          user_id: string
          name: string
          details: string | null
          available: boolean
          borrowed_by_user_id: string | null
          created_at: string
        }
        Insert: {
          id?: string
          user_id: string
          name: string
          details?: string | null
          available?: boolean
          borrowed_by_user_id?: string | null
          created_at?: string
        }
        Update: {
          id?: string
          user_id?: string
          name?: string
          details?: string | null
          available?: boolean
          borrowed_by_user_id?: string | null
          created_at?: string
        }
      }
      messages: {
        Row: {
          id: string
          item_id: string
          from_user_id: string
          to_user_id: string
          text: string
          created_at: string
        }
        Insert: {
          id?: string
          item_id: string
          from_user_id: string
          to_user_id: string
          text: string
          created_at?: string
        }
        Update: {
          id?: string
          item_id?: string
          from_user_id?: string
          to_user_id?: string
          text?: string
          created_at?: string
        }
      }
    }
  }
}

export type User = Database['public']['Tables']['users']['Row']
export type Item = Database['public']['Tables']['items']['Row']
export type Message = Database['public']['Tables']['messages']['Row']

export interface ItemWithOwner extends Item {
  owner: User
}
