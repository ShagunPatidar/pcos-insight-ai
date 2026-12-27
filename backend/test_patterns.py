from patterns import sleep_fatigue_pattern


def test_too_little_data():
    result = sleep_fatigue_pattern([{"sleep_hours": 7, "fatigue": 3}] * 5)
    assert "Not enough data" in result["message"]


def test_less_sleep_more_fatigue():
    records = [{"sleep_hours": 4 + i % 5, "fatigue": 8 - i % 5} for i in range(20)]
    result = sleep_fatigue_pattern(records)
    assert result["correlation"] == -1.0
    assert "less sleep" in result["message"]


def test_values_never_change():
    result = sleep_fatigue_pattern([{"sleep_hours": 7, "fatigue": 3}] * 20)
    assert "never changed" in result["message"]