from benchmark_storage import dataset
import numpy as np
x=dataset(1095).to_records(index=False)
assert x.itemsize==40
x.tofile('input.bin')
print(x.dtype)
