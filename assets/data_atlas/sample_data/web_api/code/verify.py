from pages import collect,load
from response import decode,request
from weather import temperatures
from webhook import receive
import sqlite3

def rejects(fn):
    try:
        fn()
    except ValueError:
        return
    raise AssertionError("Invalid input accepted")

assert len(decode(*request("demo")))==3
for status in [401,403,429,503]:
    rejects(lambda:decode(*request("demo",status)))
rejects(lambda:decode(200,"text/html","<body>"))
rejects(lambda:decode(200,"application/json","{}"))
assert decode(200,"application/json",'{"results":[]}')==[]
assert len(collect(load))==6
rejects(lambda:collect(lambda cursor:dict(results=[],next_cursor=1)))
rejects(lambda:collect(lambda cursor:dict(results=[dict(id=1,x=2),dict(id=1,x=3)],next_cursor=None)))
assert len(collect(lambda c:dict(results=[dict(id=1)]*2,next_cursor=None)))==1
rejects(lambda:temperatures({"hourly_units":{"temperature_2m":"°C"},"hourly":{"time":[1],"temperature_2m":[]}}))
db=sqlite3.connect(":memory:")
db.execute("CREATE TABLE inbox (delivery TEXT PRIMARY KEY)")
assert [receive(db,i) for i in [1,1,2]]==["Stored","Already stored","Stored"]
print("Status, schema, pagination, duplicate, weather and inbox checks passed.")
