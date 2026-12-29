SELECT measured_utc, celsius FROM room
        WHERE sensor=? ORDER BY measured_utc DESC LIMIT 30
