import requests

# Test Codeforces
def test_cf(handle):
    res = requests.get(f'https://codeforces.com/api/user.status?handle={handle}&from=1&count=50')
    if res.status_code == 200:
        data = res.json()
        print("CF Data snippet:", [sub['problem']['tags'] for sub in data['result'][:3]])
    else:
        print("CF Failed", res.status_code)

# Test Leetcode GraphQL
def test_lc(username):
    url = "https://leetcode.com/graphql/"
    query = """
    query skillStats($username: String!) {
        matchedUser(username: $username) {
            tagProblemCounts {
                advanced { tagName problemsSolved }
                intermediate { tagName problemsSolved }
                fundamental { tagName problemsSolved }
            }
        }
    }
    """
    res = requests.post(url, json={'query': query, 'variables': {'username': username}})
    if res.status_code == 200:
        print("LC Data:", res.json())
    else:
        print("LC Failed", res.status_code)

test_cf('tourist')
test_lc('tourist')
