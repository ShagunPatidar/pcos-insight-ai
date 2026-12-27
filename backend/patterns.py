from statistics import StatisticsError, correlation

MIN_DAYS = 14


def sleep_fatigue_pattern(records):
    pairs = [
        (r["sleep_hours"], r["fatigue"])
        for r in records
        if r.get("sleep_hours") is not None and r.get("fatigue") is not None
    ]
    days = len(pairs)
    if days < MIN_DAYS:
        return {"days": days, "message": f"Not enough data yet: {days} of {MIN_DAYS} days."}

    sleep, fatigue = zip(*pairs)
    try:
        score = correlation(sleep, fatigue)
    except StatisticsError:
        return {"days": days, "message": "Cannot compare: one value never changed."}

    if score <= -0.3:
        message = "Days with less sleep tended to have more fatigue."
    elif score >= 0.3:
        message = "Days with more sleep tended to have more fatigue."
    else:
        message = "No clear pattern between sleep and fatigue."

    return {
        "days": days,
        "correlation": round(score, 2),
        "message": message + " This does not show that one causes the other.",
    }