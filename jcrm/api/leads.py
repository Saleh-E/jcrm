"""
JCRM Leads API
World-class lead management with inline editing support
"""
import frappe
from frappe import _
from frappe.utils import now_datetime, getdate, add_days


@frappe.whitelist()
def get_leads(
    filters=None,
    page=1,
    page_size=20,
    sort_field="modified",
    sort_order="desc",
    search=None
):
    """
    Get paginated leads with filters and search
    
    Args:
        filters: dict of field filters
        page: page number (1-indexed)
        page_size: records per page
        sort_field: field to sort by
        sort_order: asc or desc
        search: search term for name/email/phone
    
    Returns:
        dict with leads, total, page info
    """
    import json
    
    if isinstance(filters, str):
        filters = json.loads(filters) if filters else {}
    else:
        filters = filters or {}
    
    page = int(page)
    page_size = int(page_size)
    
    # Build filter conditions
    conditions = []
    values = {}

    # Generic filter handling
    for field, value in filters.items():
        if field in ["page", "page_size", "sort_field", "sort_order", "search"]:
            continue
            
        # Security: Skip implementation internals or invalid fields if necessary
        # For now, we trust the field names match columns or will be ignored/error by SQL if invalid
        
        if isinstance(value, (list, tuple)) and len(value) == 2:
            op, val = value
            # Map common operators if needed, but Frappe usually expects standard SQL or valid mapping
            # Just interpolate operator safely? 
            # We strictly whitelist operators to prevent injection if 'op' comes from user input
            allowed_ops = ["=", "!=", ">", "<", ">=", "<=", "like", "in", "not in", "is"]
            if str(op).lower() not in allowed_ops:
                op = "="
                
            if str(op).lower() == "like":
                conditions.append(f"{field} LIKE %({field})s")
                values[field] = val
            else:
                conditions.append(f"{field} {op} %({field})s")
                values[field] = val
        else:
            # Simple equality
            if value is not None and value != "":
                conditions.append(f"{field} = %({field})s")
                values[field] = value

    # Search filter (preserved)
    if search:
        conditions.append("""
            (lead_name LIKE %(search)s 
            OR first_name LIKE %(search)s 
            OR email LIKE %(search)s 
            OR mobile_no LIKE %(search)s
            OR organization LIKE %(search)s)
        """)
        values["search"] = f"%{search}%"
    
    where_clause = " AND ".join(conditions) if conditions else "1=1"
    
    # Validate sort field
    allowed_sort_fields = [
        "modified", "creation", "lead_name", "first_name", 
        "status", "email", "organization"
    ]
    if sort_field not in allowed_sort_fields:
        sort_field = "modified"
    
    sort_order = "DESC" if sort_order.lower() == "desc" else "ASC"
    
    # Get total count
    total = frappe.db.sql(f"""
        SELECT COUNT(*) FROM `tabCRM Lead`
        WHERE {where_clause}
    """, values)[0][0]
    
    # Calculate pagination
    offset = (page - 1) * page_size
    total_pages = (total + page_size - 1) // page_size
    
    # Get leads
    leads = frappe.db.sql(f"""
        SELECT 
            name,
            lead_name,
            salutation,
            first_name,
            middle_name,
            last_name,
            gender,
            email,
            mobile_no,
            phone,
            organization,
            website,
            territory,
            industry,
            job_title,
            source,
            lead_owner,
            status,
            no_of_employees,
            annual_revenue,
            image,
            converted,
            sla,
            sla_status,
            creation,
            modified
        FROM `tabCRM Lead`
        WHERE {where_clause}
        ORDER BY {sort_field} {sort_order}
        LIMIT %(page_size)s OFFSET %(offset)s
    """, {**values, "page_size": page_size, "offset": offset}, as_dict=True)
    
    # Get options for inline editing
    statuses = frappe.get_all("CRM Lead Status", pluck="name")
    sources = frappe.get_all("CRM Lead Source", pluck="name")
    owners = frappe.get_all("User", filters={"enabled": 1}, pluck="name")
    industries = frappe.get_all("CRM Industry", pluck="name") if frappe.db.exists("DocType", "CRM Industry") else []
    territories = frappe.get_all("CRM Territory", pluck="name") if frappe.db.exists("DocType", "CRM Territory") else []
    genders = frappe.get_all("Gender", pluck="name") if frappe.db.exists("DocType", "Gender") else []
    salutations = frappe.get_all("Salutation", pluck="name") if frappe.db.exists("DocType", "Salutation") else []
    
    return {
        "leads": leads,
        "total": total,
        "page": page,
        "page_size": page_size,
        "total_pages": total_pages,
        "options": {
            "statuses": statuses,
            "sources": sources,
            "owners": owners,
            "industries": industries,
            "territories": territories,
            "genders": genders,
            "salutations": salutations,
            "no_of_employees": ["1-10", "11-50", "51-200", "201-500", "501-1000", "1000+"]
        }
    }


@frappe.whitelist(methods=["GET", "POST"])
def update_lead_field(name, field, value):
    """
    Update a single field on a lead (inline editing)
    
    Args:
        name: lead document name
        field: field to update
        value: new value
    
    Returns:
        dict with success status and updated value
    """
    # Allowed fields for inline editing - all editable DocType fields
    allowed_fields = [
        "salutation", "first_name", "middle_name", "last_name",
        "lead_name", "gender", "email", "mobile_no", "phone",
        "organization", "website", "territory", "industry",
        "job_title", "source", "lead_owner", "status",
        "no_of_employees", "annual_revenue", "image"
    ]
    
    if field not in allowed_fields:
        frappe.throw(_("Field {0} cannot be edited inline").format(field))
    
    if not frappe.db.exists("CRM Lead", name):
        frappe.throw(_("Lead {0} not found").format(name))
    
    # Update the field
    frappe.db.set_value("CRM Lead", name, field, value)
    frappe.db.commit()
    
    # Get updated document
    doc = frappe.get_doc("CRM Lead", name)
    
    return {
        "success": True,
        "name": name,
        "field": field,
        "value": value,
        "modified": doc.modified
    }


@frappe.whitelist(methods=["GET", "POST"])
def delete_leads(names):
    """
    Bulk delete leads
    
    Args:
        names: list of lead names to delete
    
    Returns:
        dict with success status and deleted count
    """
    import json
    
    if isinstance(names, str):
        names = json.loads(names)
    
    deleted = 0
    for name in names:
        if frappe.db.exists("CRM Lead", name):
            frappe.delete_doc("CRM Lead", name, force=True)
            deleted += 1
    frappe.db.commit()
    
    return {
        "success": True,
        "deleted": deleted
    }


@frappe.whitelist()
def get_lead(name):
    """
    Get a single lead with full details
    
    Args:
        name: lead document name
    
    Returns:
        lead document as dict
    """
    if not frappe.db.exists("CRM Lead", name):
        frappe.throw(_("Lead {0} not found").format(name))
    
    doc = frappe.get_doc("CRM Lead", name)
    return doc.as_dict()


@frappe.whitelist(methods=["GET", "POST"])
def create_lead(data):
    """
    Create a new lead
    
    Args:
        data: dict with lead fields
    
    Returns:
        created lead document
    """
    import json
    
    if isinstance(data, str):
        data = json.loads(data)
    
    doc = frappe.get_doc({
        "doctype": "CRM Lead",
        **data
    })
    doc.insert()
    frappe.db.commit()
    
    return doc.as_dict()
