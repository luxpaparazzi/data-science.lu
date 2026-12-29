SELECT received, value FROM readings
        WHERE source=? AND metric='energy' AND unit='Wh'
        ORDER BY received
