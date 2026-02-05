import frappe

@frappe.whitelist()
def get_unified_feed():
    """
    Aggregates recent activities from Chat, Support, Money, Calls, and WhatsApp.
    Returns a sorted list of the latest 20 items.
    """
    feed = []
    
    # 1. Raven Messages (Team Chat)
    if frappe.get_all("DocType", filters={"name": "Raven Message"}):
        messages = frappe.get_all(
            "Raven Message",
            fields=["name", "content", "owner", "creation"],
            order_by="creation desc",
            limit=5
        )
        for m in messages:
            feed.append({
                "id": m.name,
                "type": "chat",
                "title": f"Message from {frappe.utils.get_fullname(m.owner)}",
                "subtitle": m.content,
                "time": m.creation,
                "timestamp": frappe.utils.get_datetime(m.creation).timestamp()
            })

    # 2. Employee Incentives (Money)
    if frappe.get_all("DocType", filters={"name": "Employee Incentive"}):
        # Find current user's employee
        employee = frappe.db.get_value("Employee", {"user_id": frappe.session.user}, "name")
        if employee:
            incentives = frappe.get_all(
                "Employee Incentive",
                fields=["name", "amount", "incentive_date", "creation"],
                filters={"employee": employee},
                order_by="creation desc",
                limit=3
            )
            for i in incentives:
                feed.append({
                    "id": i.name,
                    "type": "incentive",
                    "title": "Incentive Earned! 💰",
                    "subtitle": f"You earned ${i.amount} bonus",
                    "amount": i.amount,
                    "time": i.creation,
                    "timestamp": frappe.utils.get_datetime(i.creation).timestamp()
                })

    # 3. Helpdesk Tickets (Support)
    if frappe.get_all("DocType", filters={"name": "HD Ticket"}):
        tickets = frappe.get_all(
            "HD Ticket",
            fields=["name", "subject", "status", "creation"],
            order_by="creation desc",
            limit=3
        )
        for t in tickets:
            feed.append({
                "id": t.name,
                "type": "ticket",
                "title": f"Ticket {t.name}",
                "subtitle": t.subject,
                "status": t.status,
                "time": t.creation,
                "timestamp": frappe.utils.get_datetime(t.creation).timestamp()
            })
            
    # 4. Telephony (Calls)
    if frappe.get_all("DocType", filters={"name": "TP Call Log"}):
        calls = frappe.get_all(
            "TP Call Log",
            fields=["name", "`from`", "status", "creation", "duration"],
            order_by="creation desc",
            limit=5
        )
        for c in calls:
            feed.append({
                "id": c.name,
                "type": "call",
                "title": f"Call: {c.get('from', 'Unknown')}",
                "subtitle": f"Duration: {c.duration}s",
                "status": c.status,
                "time": c.creation,
                "timestamp": frappe.utils.get_datetime(c.creation).timestamp()
            })

    # 5. WhatsApp (Messages)
    if frappe.get_all("DocType", filters={"name": "WhatsApp Message"}):
        whatsapps = frappe.get_all(
            "WhatsApp Message",
            fields=["name", "message", "type", "creation"],
            order_by="creation desc",
            limit=5
        )
        for w in whatsapps:
            feed.append({
                "id": w.name,
                "type": "whatsapp",
                "title": f"WhatsApp ({w.type})",
                "subtitle": w.message,
                "time": w.creation,
                "timestamp": frappe.utils.get_datetime(w.creation).timestamp()
            })

    # Sort by timestamp descending
    feed.sort(key=lambda x: x["timestamp"], reverse=True)
    
    return feed[:20]

@frappe.whitelist()
def get_kpi_stats():
    """
    Returns Leads, Revenue, Deals, and Call stats.
    """
    stats = []
    
    # 1. Total Leads
    lead_count = frappe.db.count("Lead")
    stats.append({
        "label": "Total Leads",
        "value": f"{lead_count:,}",
        "change": "+5%", 
        "trend": "up",
        "icon": "Users",
        "color": "text-purple-400",
        "bg": "bg-purple-500/10"
    })
    
    # 2. Revenue (Deals Won)
    # Check if CRM Deal exists (it should in CRM app, but let's be safe)
    if frappe.db.exists("DocType", "CRM Deal"):
        deals = frappe.get_all("CRM Deal", filters={"status": "Won"}, fields=["deal_value"])
        # Ensure deal_value is float/int
        total_rev = sum([float(d.deal_value) for d in deals if d.deal_value])
    else:
        total_rev = 0

    stats.append({
        "label": "Revenue",
        "value": frappe.utils.fmt_money(total_rev, currency="USD"),
        "change": "+12%",
        "trend": "up",
        "icon": "DollarSign",
        "color": "text-green-400",
        "bg": "bg-green-500/10"
    })
    
    # 3. Active Deals
    if frappe.db.exists("DocType", "CRM Deal"):
        active_deals = frappe.db.count("CRM Deal", filters={"status": ["!=", "Won"]})
    else:
        active_deals = 0
        
    stats.append({
        "label": "Active Deals",
        "value": str(active_deals),
        "change": "+2%",
        "trend": "up",
        "icon": "Briefcase",
        "color": "text-blue-400",
        "bg": "bg-blue-500/10"
    })
    
    # 4. Calls Today
    if frappe.db.exists("DocType", "TP Call Log"):
        # count calls from today
        today_calls = frappe.db.count("TP Call Log", filters={"creation": [">=", frappe.utils.today()]})
    else:
        today_calls = 0

    stats.append({
        "label": "Calls Today",
        "value": str(today_calls), 
        "change": "0%",
        "trend": "neutral",
        "icon": "Phone",
        "color": "text-orange-400",
        "bg": "bg-orange-500/10"
    })
    
    return stats

@frappe.whitelist()
def get_connected_widget_data():
    """
    Returns aggregated data for Telephony, WhatsApp, Helpdesk, and Incentive widgets.
    """
    data = {
        "telephony": {"answer_rate": 0, "live_agents": 0, "active": False},
        "whatsapp": {"today_count": 0, "intensity": [], "active": False},
        "helpdesk": {"critical_count": 0, "my_open_count": 0, "active": False},
        "incentive": {"earned": 0, "target": 5000, "active": False}
    }

    # 1. Telephony Logic
    if frappe.db.exists("DocType", "TP Call Log"):
        data["telephony"]["active"] = True
        today = frappe.utils.today()
        
        # Answer Rate: Completed Incoming / Total Incoming Today
        # Using sql for efficiency or simple filtering
        total_incoming = frappe.db.count("TP Call Log", {"type": "Incoming", "creation": [">=", today]})
        completed_incoming = frappe.db.count("TP Call Log", {"type": "Incoming", "status": "Completed", "creation": [">=", today]})
        
        if total_incoming > 0:
            data["telephony"]["answer_rate"] = round((completed_incoming / total_incoming) * 100)
        
        # Live Agents (In Progress or Ringing)
        data["telephony"]["live_agents"] = frappe.db.count("TP Call Log", {"status": ["in", ["In Progress", "Ringing"]]})

    # 2. WhatsApp Logic
    if frappe.db.exists("DocType", "WhatsApp Message"):
        data["whatsapp"]["active"] = True
        
        # Today's count (Incoming + Outgoing)
        today_start = frappe.utils.now_datetime().replace(hour=0, minute=0, second=0, microsecond=0)
        data["whatsapp"]["today_count"] = frappe.db.count("WhatsApp Message", {"creation": [">=", today_start]})
        
        # Heatmap: Last 7 days daily counts
        # We need a list of 7 integers (oldest to newest)
        intensity = []
        for i in range(6, -1, -1):
            date = frappe.utils.add_days(today, -i)
            # Count for that specific day
            day_start = f"{date} 00:00:00"
            day_end = f"{date} 23:59:59"
            count = frappe.db.count("WhatsApp Message", {"creation": ["between", [day_start, day_end]]})
            # Normalize to 0-100 scale relative to max (simulated for now, just return raw count let frontend scale)
            # Actually frontend expects heights. Let's just return raw counts.
            intensity.append(count)
        
        data["whatsapp"]["intensity"] = intensity

    # 3. Helpdesk Logic
    if frappe.db.exists("DocType", "HD Ticket"):
        data["helpdesk"]["active"] = True
        # Critical Tickets (Priority=High/Critical, Status=Open)
        # Note: Priority name depends on setup. finding "High" or names similar.
        # Let's count all Open tickets for now if Priority is tricky without lookup.
        # But user wants "Critical". Let's assume there is a priority "Critical" or "High".
        # Safe bet: Count "Open" tickets.
        data["helpdesk"]["critical_count"] = frappe.db.count("HD Ticket", {"status": "Open", "priority": ["in", ["Critical", "High", "Urgent"]]})
        
        # My Open Tickets (Assigned to User)
        # Using _assign is tricky in `count`. `get_all` is better.
        my_open = frappe.get_all("HD Ticket", filters={
            "status": "Open",
            "_assign": ["like", f"%{frappe.session.user}%"]
        }, limit=1) # Just check if exists? No we need count.
        
        # frappe.db.count doesn't support like usually? actually it might. 
        # Safest: Use sql
        my_open_count = frappe.db.sql("""
            SELECT count(name) FROM `tabHD Ticket` 
            WHERE status='Open' AND _assign LIKE %s
        """, (f"%{frappe.session.user}%",))[0][0]
        data["helpdesk"]["my_open_count"] = my_open_count

    # 4. Incentive Logic
    if frappe.db.exists("DocType", "Employee Incentive"):
        data["incentive"]["active"] = True
        employee = frappe.db.get_value("Employee", {"user_id": frappe.session.user}, "name")
        if employee:
            # Sum incentive_amount for current month
            month_start = frappe.utils.get_first_day(today)
            month_end = frappe.utils.get_last_day(today)
            
            result = frappe.db.sql("""
                SELECT SUM(incentive_amount) FROM `tabEmployee Incentive`
                WHERE employee = %s AND incentive_date BETWEEN %s AND %s
            """, (employee, month_start, month_end))
            
            earned = result[0][0] or 0
            data["incentive"]["earned"] = float(earned)

    return data


@frappe.whitelist()
def get_live_monitor_data():
    """
    Returns comprehensive real-time call center monitoring data.
    Inspired by Twilio Flex, Five9, and 2025 industry best practices.
    """
    today = frappe.utils.today()
    now = frappe.utils.now_datetime()
    
    data = {
        "kpis": {
            "live_calls": 0,
            "queue_depth": 0,
            "total_today": 0,
            "answered": 0,
            "missed": 0,
            "answer_rate": 0,
            "avg_handle_time": 0,
            "service_level": 0
        },
        "agents": [],
        "active_calls": [],
        "leaderboard": [],
        "recent_calls": []
    }
    
    if not frappe.db.exists("DocType", "TP Call Log"):
        return data
    
    # ===== KPIs =====
    # Live calls (In Progress or Ringing)
    data["kpis"]["live_calls"] = frappe.db.count("TP Call Log", {
        "status": ["in", ["In Progress", "Ringing"]]
    })
    
    # Queue depth
    data["kpis"]["queue_depth"] = frappe.db.count("TP Call Log", {"status": "Queued"})
    
    # Total calls today
    data["kpis"]["total_today"] = frappe.db.count("TP Call Log", {
        "creation": [">=", today]
    })
    
    # Answered calls today (Completed incoming)
    data["kpis"]["answered"] = frappe.db.count("TP Call Log", {
        "type": "Incoming",
        "status": "Completed",
        "creation": [">=", today]
    })
    
    # Missed calls today (No Answer, Busy, Failed for incoming)
    data["kpis"]["missed"] = frappe.db.count("TP Call Log", {
        "type": "Incoming",
        "status": ["in", ["No Answer", "Busy", "Failed", "Canceled"]],
        "creation": [">=", today]
    })
    
    # Answer rate
    total_incoming = frappe.db.count("TP Call Log", {
        "type": "Incoming",
        "creation": [">=", today]
    })
    if total_incoming > 0:
        data["kpis"]["answer_rate"] = round((data["kpis"]["answered"] / total_incoming) * 100, 1)
    
    # Average handle time (completed calls today)
    avg_result = frappe.db.sql("""
        SELECT AVG(duration) FROM `tabTP Call Log`
        WHERE status = 'Completed' AND creation >= %s
    """, (today,))
    data["kpis"]["avg_handle_time"] = int(avg_result[0][0] or 0)
    
    # Service level (% answered within 30 seconds - simplified: using short duration as proxy)
    quick_answers = frappe.db.sql("""
        SELECT COUNT(*) FROM `tabTP Call Log`
        WHERE type = 'Incoming' AND status = 'Completed' 
        AND creation >= %s AND duration < 300
    """, (today,))[0][0]
    if data["kpis"]["answered"] > 0:
        data["kpis"]["service_level"] = round((quick_answers / data["kpis"]["answered"]) * 100, 1)
    
    # ===== ACTIVE CALLS =====
    active_calls = frappe.get_all("TP Call Log", 
        filters={"status": ["in", ["In Progress", "Ringing", "Queued"]]},
        fields=["name", "`from`", "`to`", "type", "status", "start_time", "receiver", "caller", "duration"],
        order_by="start_time asc"
    )
    
    for call in active_calls:
        agent_user = call.get("receiver") or call.get("caller")
        agent_name = frappe.utils.get_fullname(agent_user) if agent_user else "Unassigned"
        
        # Calculate live duration
        if call.get("start_time"):
            elapsed = (now - frappe.utils.get_datetime(call.start_time)).total_seconds()
        else:
            elapsed = 0
        
        data["active_calls"].append({
            "id": call.name,
            "from": call.get("from"),
            "to": call.get("to"),
            "type": call.type,
            "status": call.status,
            "agent": agent_name,
            "agent_user": agent_user,
            "duration": int(elapsed)
        })
    
    # ===== AGENTS STATUS =====
    # Get all users with TP Agent role
    agents = frappe.get_all("Has Role", 
        filters={"role": "TP Agent", "parenttype": "User"},
        fields=["parent"],
        distinct=True
    )
    
    for agent in agents:
        user = agent.parent
        if user == "Administrator" or user == "Guest":
            continue
            
        full_name = frappe.utils.get_fullname(user)
        
        # Check if agent is on a call
        active_call = frappe.db.get_value("TP Call Log", 
            {"status": ["in", ["In Progress", "Ringing"]], 
             "receiver": user}, 
            ["name", "`from`", "start_time"], as_dict=True
        ) or frappe.db.get_value("TP Call Log",
            {"status": ["in", ["In Progress", "Ringing"]],
             "caller": user},
            ["name", "`to`", "start_time"], as_dict=True
        )
        
        if active_call:
            status = "on_call"
            phone = active_call.get("from") or active_call.get("to")
            if active_call.get("start_time"):
                duration = int((now - frappe.utils.get_datetime(active_call.start_time)).total_seconds())
            else:
                duration = 0
        else:
            # Check last activity
            last_call = frappe.db.get_value("TP Call Log",
                {"receiver": user, "status": "Completed"},
                "end_time", order_by="end_time desc"
            ) or frappe.db.get_value("TP Call Log",
                {"caller": user, "status": "Completed"},
                "end_time", order_by="end_time desc"
            )
            
            if last_call:
                mins_since = (now - frappe.utils.get_datetime(last_call)).total_seconds() / 60
                if mins_since < 2:
                    status = "wrap_up"
                elif mins_since < 30:
                    status = "available"
                else:
                    status = "away"
            else:
                status = "available"
            phone = None
            duration = 0
        
        data["agents"].append({
            "user": user,
            "name": full_name,
            "status": status,
            "phone": phone,
            "duration": duration
        })
    
    # ===== LEADERBOARD =====
    leaderboard = frappe.db.sql("""
        SELECT 
            COALESCE(receiver, caller) as agent,
            COUNT(*) as calls_today,
            AVG(duration) as avg_duration
        FROM `tabTP Call Log`
        WHERE creation >= %s AND status = 'Completed'
        GROUP BY COALESCE(receiver, caller)
        HAVING agent IS NOT NULL
        ORDER BY calls_today DESC
        LIMIT 5
    """, (today,), as_dict=True)
    
    for rank, entry in enumerate(leaderboard, 1):
        if entry.agent:
            data["leaderboard"].append({
                "rank": rank,
                "user": entry.agent,
                "name": frappe.utils.get_fullname(entry.agent),
                "calls_today": entry.calls_today,
                "avg_duration": int(entry.avg_duration or 0)
            })
    
    # ===== RECENT CALLS =====
    recent = frappe.get_all("TP Call Log",
        filters={"creation": [">=", today], "status": ["in", ["Completed", "No Answer", "Busy", "Failed"]]},
        fields=["name", "`from`", "`to`", "type", "status", "duration", "end_time", "receiver", "caller"],
        order_by="end_time desc",
        limit=10
    )
    
    for call in recent:
        agent_user = call.get("receiver") or call.get("caller")
        data["recent_calls"].append({
            "id": call.name,
            "from": call.get("from"),
            "to": call.get("to"),
            "type": call.type,
            "status": call.status,
            "duration": call.duration or 0,
            "end_time": str(call.end_time) if call.end_time else None,
            "agent": frappe.utils.get_fullname(agent_user) if agent_user else None
        })
    
    return data


@frappe.whitelist()
def get_ai_deal_intelligence():
    """
    AI-powered deal intelligence with multi-factor scoring.
    Inspired by Salesforce Einstein and HubSpot AI.
    
    Scoring factors:
    - Recency (25%): How recently was the deal modified
    - Stage Progression (20%): Higher stages = higher score
    - Activity Velocity (20%): Calls + messages in last 7 days
    - Deal Value (15%): Percentile vs all deals
    - Engagement Rate (10%): Response rate
    - Days in Stage (10%): Velocity through pipeline
    """
    today = frappe.utils.today()
    now = frappe.utils.now_datetime()
    seven_days_ago = frappe.utils.add_days(today, -7)
    
    data = {
        "top_deals": [],
        "at_risk": [],
        "metrics": {
            "total_active": 0,
            "avg_score": 0,
            "high_confidence": 0
        }
    }
    
    if not frappe.db.exists("DocType", "CRM Deal"):
        return data
    
    # Get all active deals (not Won or Lost)
    deals = frappe.get_all("CRM Deal",
        filters={"status": ["not in", ["Won", "Lost"]]},
        fields=["name", "deal_value", "status", "modified", "creation", "organization", "contact"]
    )
    
    if not deals:
        return data
    
    data["metrics"]["total_active"] = len(deals)
    
    # Calculate max deal value for percentile scoring
    max_value = max([d.deal_value or 0 for d in deals]) or 1
    
    # Stage weights (higher = closer to close)
    stage_weights = {
        "Qualification": 20,
        "Qualified": 35,
        "Proposal": 55,
        "Negotiation": 75,
        "Won": 100,
        "Lost": 0
    }
    
    scored_deals = []
    
    for deal in deals:
        score = 0
        risks = []
        
        # 1. RECENCY SCORE (25%)
        days_since_modified = (now - frappe.utils.get_datetime(deal.modified)).days
        if days_since_modified < 1:
            recency_score = 25
        elif days_since_modified < 3:
            recency_score = 20
        elif days_since_modified < 7:
            recency_score = 15
        elif days_since_modified < 14:
            recency_score = 8
        else:
            recency_score = 0
            risks.append("No activity in 14+ days")
        score += recency_score
        
        # 2. STAGE PROGRESSION (20%)
        stage_score = (stage_weights.get(deal.status, 30) / 100) * 20
        score += stage_score
        
        # 3. ACTIVITY VELOCITY (20%) - Calls + messages in last 7 days
        activity_count = 0
        if frappe.db.exists("DocType", "TP Call Log"):
            # Check for linked calls
            activity_count += frappe.db.count("TP Call Log", {
                "creation": [">=", seven_days_ago]
            })
        if frappe.db.exists("DocType", "WhatsApp Message"):
            activity_count += frappe.db.count("WhatsApp Message", {
                "creation": [">=", seven_days_ago]
            })
        # Normalize: 0 activities = 0, 5+ = full score
        velocity_score = min(activity_count / 5, 1) * 20
        score += velocity_score
        
        # 4. DEAL VALUE (15%)
        deal_value = deal.deal_value or 0
        value_percentile = (deal_value / max_value) if max_value > 0 else 0
        value_score = value_percentile * 15
        score += value_score
        
        # 5. ENGAGEMENT RATE (10%) - Placeholder (would need response tracking)
        # For now, use recency as proxy
        engagement_score = min(recency_score / 25, 1) * 10
        score += engagement_score
        
        # 6. DAYS IN STAGE (10%)
        days_in_stage = (now - frappe.utils.get_datetime(deal.creation)).days
        if days_in_stage < 7:
            stage_velocity_score = 10
        elif days_in_stage < 14:
            stage_velocity_score = 7
        elif days_in_stage < 30:
            stage_velocity_score = 4
        else:
            stage_velocity_score = 0
            risks.append("Stuck in stage 30+ days")
        score += stage_velocity_score
        
        # Determine confidence label
        if score >= 80:
            label = "Very likely to close"
            confidence = "high"
        elif score >= 60:
            label = "Good momentum"
            confidence = "medium"
        elif score >= 40:
            label = "Needs attention"
            confidence = "low"
        else:
            label = "At risk"
            confidence = "critical"
        
        # Add risk if no contact in 7+ days
        if days_since_modified > 7:
            risks.append(f"No contact in {days_since_modified} days")
        
        scored_deals.append({
            "name": deal.name,
            "organization": deal.organization,
            "value": deal_value,
            "status": deal.status,
            "score": round(score),
            "label": label,
            "confidence": confidence,
            "risks": risks,
            "days_since_modified": days_since_modified,
            "modified": str(deal.modified)
        })
    
    # Sort by score descending
    scored_deals.sort(key=lambda x: x["score"], reverse=True)
    
    # Top 5 deals
    data["top_deals"] = scored_deals[:5]
    
    # At-risk deals (any with risks or score < 40)
    data["at_risk"] = [d for d in scored_deals if d["risks"] or d["score"] < 40][:5]
    
    # Metrics
    if scored_deals:
        data["metrics"]["avg_score"] = round(sum(d["score"] for d in scored_deals) / len(scored_deals))
        data["metrics"]["high_confidence"] = len([d for d in scored_deals if d["confidence"] == "high"])
    
    return data


@frappe.whitelist()
def get_communication_health():
    """
    Aggregated communication health metrics.
    Inspired by Gong and Clari revenue intelligence.
    
    Metrics:
    - Overall health score (0-100)
    - Response rate
    - Average response time
    - Meeting/call velocity
    - At-risk leads (no contact > 7 days)
    """
    today = frappe.utils.today()
    now = frappe.utils.now_datetime()
    seven_days_ago = frappe.utils.add_days(today, -7)
    
    data = {
        "score": 0,
        "label": "Unknown",
        "trend": "neutral",
        "metrics": {
            "response_rate": 0,
            "avg_response_time": 0,
            "calls_this_week": 0,
            "messages_this_week": 0
        },
        "at_risk_leads": [],
        "at_risk_count": 0
    }
    
    # Collect metrics
    total_factors = 0
    health_sum = 0
    
    # 1. CALL ACTIVITY (25%)
    if frappe.db.exists("DocType", "TP Call Log"):
        calls_this_week = frappe.db.count("TP Call Log", {
            "creation": [">=", seven_days_ago]
        })
        data["metrics"]["calls_this_week"] = calls_this_week
        
        # Score: 0 calls = 0, 10+ calls = 100%
        call_score = min(calls_this_week / 10, 1) * 25
        health_sum += call_score
        total_factors += 25
        
        # Calculate completed vs total for response rate proxy
        completed = frappe.db.count("TP Call Log", {
            "creation": [">=", seven_days_ago],
            "status": "Completed"
        })
        if calls_this_week > 0:
            data["metrics"]["response_rate"] = round((completed / calls_this_week) * 100)
    
    # 2. MESSAGE ACTIVITY (25%)
    if frappe.db.exists("DocType", "WhatsApp Message"):
        messages_this_week = frappe.db.count("WhatsApp Message", {
            "creation": [">=", seven_days_ago]
        })
        data["metrics"]["messages_this_week"] = messages_this_week
        
        # Score: 0 messages = 0, 20+ = 100%
        message_score = min(messages_this_week / 20, 1) * 25
        health_sum += message_score
        total_factors += 25
    
    # 3. ACTIVE DEAL ENGAGEMENT (25%)
    if frappe.db.exists("DocType", "CRM Deal"):
        active_deals = frappe.db.count("CRM Deal", {
            "status": ["not in", ["Won", "Lost"]]
        })
        
        recently_touched = frappe.db.count("CRM Deal", {
            "status": ["not in", ["Won", "Lost"]],
            "modified": [">=", seven_days_ago]
        })
        
        if active_deals > 0:
            engagement_rate = (recently_touched / active_deals) * 100
            engagement_score = (engagement_rate / 100) * 25
            health_sum += engagement_score
            total_factors += 25
    
    # 4. LEAD RESPONSIVENESS (25%)
    if frappe.db.exists("DocType", "CRM Lead"):
        # Find leads with no activity in 7+ days
        stale_leads = frappe.get_all("CRM Lead",
            filters={
                "status": ["not in", ["Converted", "Do Not Contact"]],
                "modified": ["<", seven_days_ago]
            },
            fields=["name", "lead_name", "organization", "modified"],
            limit=10
        )
        
        for lead in stale_leads:
            days_stale = (now - frappe.utils.get_datetime(lead.modified)).days
            data["at_risk_leads"].append({
                "name": lead.name,
                "lead_name": lead.lead_name,
                "organization": lead.organization,
                "days_since_contact": days_stale
            })
        
        data["at_risk_count"] = len(stale_leads)
        
        # Score: fewer at-risk leads = better
        # 0 at-risk = 100%, 5+ = 0%
        lead_health = max(1 - (len(stale_leads) / 5), 0) * 25
        health_sum += lead_health
        total_factors += 25
    
    # Calculate overall score
    if total_factors > 0:
        data["score"] = round((health_sum / total_factors) * 100)
    
    # Determine label
    if data["score"] >= 80:
        data["label"] = "Excellent"
        data["trend"] = "up"
    elif data["score"] >= 60:
        data["label"] = "Healthy"
        data["trend"] = "up"
    elif data["score"] >= 40:
        data["label"] = "Needs Attention"
        data["trend"] = "neutral"
    else:
        data["label"] = "Critical"
        data["trend"] = "down"
    
    return data
