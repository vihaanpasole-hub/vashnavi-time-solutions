const projectUrl = "https://iumvqaulmhszziwjystt.supabase.co";
const publishableKey = "sb_publishable_qLmOCJUma91gIs8ekd8O-Q_9GsVqTqk";
const db = projectUrl && publishableKey && window.supabase.createClient(projectUrl,publishableKey,{
 auth:{persistSession:false,detectSessionInUrl:false}
});
