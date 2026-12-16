// Pure helpers for preview navigation and non-authoritative display labels.
export function notificationDestination(kind,admin,hasProject){
 if(admin&&kind==="inquiry_new")return "inquiries";
 if(admin&&["renewal_due","renewal_overdue"].includes(kind))return "services";
 if(!hasProject)return null;
 if(["module_requested","module_approved","module_declined"].includes(kind))return "module_offers";
 if(["update_published","review_requested","review_approved","review_changes"].includes(kind))return "portal_projects";
 return null;
}
export function memberName(members,userId){
 if(!Array.isArray(members)||typeof userId!=="string")return "";
 const row=members.find(x=>x&&x.user_id===userId);
 return typeof row?.display_name==="string"?row.display_name.trim():"";
}
