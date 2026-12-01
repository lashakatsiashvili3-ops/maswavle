// Supabase-ის პროექტის მონაცემები. ორივე მნიშვნელობა საჯაროა (anon key განკუთვნილია ბრაუზერისთვის;
// მონაცემებს მონაცემთა ბაზის წესები იცავს — იხილეთ supabase/schema.sql).
// სანამ ეს ველები ცარიელია, აპლიკაცია ანგარიშების გარეშე მუშაობს და პროგრესს ბრაუზერში ინახავს.
export const SUPABASE_URL: string = import.meta.env.VITE_SUPABASE_URL || '';
export const SUPABASE_ANON_KEY: string = import.meta.env.VITE_SUPABASE_ANON_KEY || '';
export const accountsEnabled = () => !!(SUPABASE_URL && SUPABASE_ANON_KEY);
