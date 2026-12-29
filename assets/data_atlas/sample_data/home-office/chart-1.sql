SELECT received, value FROM readings
        WHERE source=? AND metric='desk' ORDER BY received
