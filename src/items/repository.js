const TABLE = 'grocery_items';
const COLUMNS = 'id, user_id, name, quantity, unit, notes, created_at';

const toItem = (row) => ({
  id: row.id,
  userId: row.user_id,
  name: row.name,
  quantity: row.quantity,
  unit: row.unit,
  notes: row.notes,
  createdAt: row.created_at,
});

const unwrap = ({ data, error }) => {
  if (error) throw new Error(`Supabase query failed: ${error.message}`, { cause: error });
  return data;
};

// Pass a client acting as the user, so Row Level Security applies. Queries also
// filter by userId as a second safeguard.
export const createItemsRepository = (supabase) => ({
  async create(userId, { name, quantity, unit, notes }) {
    const row = unwrap(
      await supabase
        .from(TABLE)
        .insert({ user_id: userId, name, quantity, unit, notes })
        .select(COLUMNS)
        .single()
    );
    return toItem(row);
  },

  async list(userId) {
    const rows = unwrap(
      await supabase
        .from(TABLE)
        .select(COLUMNS)
        .eq('user_id', userId)
        .order('created_at', { ascending: false })
    );
    return rows.map(toItem);
  },

  async get(userId, id) {
    const row = unwrap(
      await supabase.from(TABLE).select(COLUMNS).eq('user_id', userId).eq('id', id).maybeSingle()
    );
    return row && toItem(row);
  },

  // Returns false when the item does not exist or belongs to someone else.
  async remove(userId, id) {
    const rows = unwrap(
      await supabase.from(TABLE).delete().eq('user_id', userId).eq('id', id).select('id')
    );
    return rows.length > 0;
  },
});

export async function pingDatabase(supabase) {
  unwrap(await supabase.from(TABLE).select('id').limit(1));
}
