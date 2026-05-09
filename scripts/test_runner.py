from cis_post import send_to_cis
from agnet_post import send_to_agnet

def run_tests():
    results = []

    for i in range(100):

        payload = {
            "test_id": i,
            "customer": f"customer_{i}",
            "amount": i * 10
        }

        cis_response = send_to_cis(payload)

        agnet_response = send_to_agnet({
            "cis_result": cis_response
        })

        test_result = {
            "test_number": i,
            "cis_status": cis_response.get("status"),
            "agnet_status": agnet_response.get("status")
        }

        results.append(test_result)

        print(f"Completed Test #{i}")

    print(f"\nTotal Tests Executed: {len(results)}")

    return results

if __name__ == "__main__":
    run_tests()
