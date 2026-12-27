"""Optional local FIT decoder (requires garmin-fit-sdk).

Run only with an authorised, locally supplied FIT activity; not a public-site
example. The Python SDK decodes only. File not included in this package.
"""
def extract_records(messages):
    fields=("timestamp","heart_rate","speed","cadence","distance")
    return [{field:record.get(field) for field in fields}
            for record in messages.get("record_mesgs",[])]

def decode(path):
    from garmin_fit_sdk import Decoder, Stream
    messages, errors=Decoder(Stream.from_file(path)).read()
    if errors:
        raise ValueError(errors)
    return extract_records(messages)

if __name__=="__main__":
    import argparse
    parser=argparse.ArgumentParser(description=__doc__)
    parser.add_argument("fit_file")
    args=parser.parse_args()
    for row in decode(args.fit_file)[:5]:
        print(row)
