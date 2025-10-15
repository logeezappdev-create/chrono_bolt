import { createClient } from '@supabase/supabase-js';

const supabaseUrl = import.meta.env.VITE_SUPABASE_URL;
const supabaseAnonKey = import.meta.env.VITE_SUPABASE_ANON_KEY;

export const supabase = createClient(supabaseUrl, supabaseAnonKey);

export const saveSettings = async (settings: any) => {
  try {
    const { data: existing } = await supabase
      .from('settings')
      .select('id')
      .maybeSingle();

    if (existing) {
      const { error } = await supabase
        .from('settings')
        .update({ data: settings, updated_at: new Date().toISOString() })
        .eq('id', existing.id);

      if (error) throw error;
    } else {
      const { error } = await supabase
        .from('settings')
        .insert({ data: settings, updated_at: new Date().toISOString() });

      if (error) throw error;
    }

    return { success: true };
  } catch (error) {
    console.error('Error saving settings:', error);
    return { success: false, error };
  }
};

export const loadSettings = async () => {
  try {
    const { data, error } = await supabase
      .from('settings')
      .select('data')
      .maybeSingle();

    if (error) throw error;

    return { success: true, data: data?.data || null };
  } catch (error) {
    console.error('Error loading settings:', error);
    return { success: false, error };
  }
};

export const saveHistoryItem = async (item: any) => {
  try {
    const { error } = await supabase
      .from('history_items')
      .insert({
        process_name: item.processName,
        process_time: item.processTime,
        custom_fields: item.customFields || [],
        incidents: item.incidents || [],
        completed_at: item.completedAt || new Date().toISOString()
      });

    if (error) throw error;
    return { success: true };
  } catch (error) {
    console.error('Error saving history item:', error);
    return { success: false, error };
  }
};

export const loadHistoryItems = async () => {
  try {
    const { data, error } = await supabase
      .from('history_items')
      .select('*')
      .order('completed_at', { ascending: false });

    if (error) throw error;

    const formattedData = data?.map(item => ({
      id: item.id,
      processName: item.process_name,
      processTime: item.process_time,
      customFields: item.custom_fields,
      incidents: item.incidents,
      completedAt: item.completed_at
    })) || [];

    return { success: true, data: formattedData };
  } catch (error) {
    console.error('Error loading history items:', error);
    return { success: false, error };
  }
};

export const saveTemplate = async (template: any) => {
  try {
    const { error } = await supabase
      .from('templates')
      .insert({
        name: template.name,
        process_name: template.processName || '',
        fields: template.fields || [],
        incident_fields: template.incidentFields || [],
        custom_labels: template.customLabels || {}
      });

    if (error) throw error;
    return { success: true };
  } catch (error) {
    console.error('Error saving template:', error);
    return { success: false, error };
  }
};

export const loadTemplates = async () => {
  try {
    const { data, error } = await supabase
      .from('templates')
      .select('*')
      .order('created_at', { ascending: false });

    if (error) throw error;

    const formattedData = data?.map(item => ({
      id: item.id,
      name: item.name,
      processName: item.process_name,
      fields: item.fields,
      incidentFields: item.incident_fields,
      customLabels: item.custom_labels
    })) || [];

    return { success: true, data: formattedData };
  } catch (error) {
    console.error('Error loading templates:', error);
    return { success: false, error };
  }
};

export const deleteTemplate = async (id: string) => {
  try {
    const { error } = await supabase
      .from('templates')
      .delete()
      .eq('id', id);

    if (error) throw error;
    return { success: true };
  } catch (error) {
    console.error('Error deleting template:', error);
    return { success: false, error };
  }
};

export const deleteHistoryItem = async (id: string) => {
  try {
    const { error } = await supabase
      .from('history_items')
      .delete()
      .eq('id', id);

    if (error) throw error;
    return { success: true };
  } catch (error) {
    console.error('Error deleting history item:', error);
    return { success: false, error };
  }
};
