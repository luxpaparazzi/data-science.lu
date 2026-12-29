SELECT received_utc, watts FROM readings
        WHERE device=? ORDER BY received_utc DESC LIMIT 10
