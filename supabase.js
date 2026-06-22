const { createClient } = require('@supabase/supabase-js');

const supabaseUrl = 'https://bweaidvtefkfumkygmdc.supabase.co';
const supabaseAnonKey = 'sb_publishable_Mg1MjD1Cojh5Qg5KxVS1Eg_Ol2ay_6e';

const supabase = createClient(supabaseUrl, supabaseAnonKey);

module.exports = supabase;
