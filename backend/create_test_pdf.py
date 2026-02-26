import fitz

doc = fitz.open()
page = doc.new_page()

text = """
Quantum Computing Fundamentals
Quantum computing is a rapidly-emerging technology that harnesses the laws of quantum mechanics to solve problems too complex for classical computers. 
Qubits are the basic unit of information in quantum computing. Unlike classical bits which are 0 or 1, qubits can be in a superposition of both states simultaneously.
Quantum entanglement allows qubits that are separated by incredible distances to interact with each other instantaneously (not restricted to the speed of light).
The most famous quantum algorithm is Shor's algorithm, which can factor large prime numbers exponentially faster than classical algorithms.
Grover's algorithm provides a quadratic speedup for unstructured database searches.
"""

# Insert text
p = fitz.Point(50, 72)
page.insert_text(p, text, fontsize=12)

# Save
doc.save("p:/college/projects/STC2/backend/sample_subject_data.pdf")
print("PDF generated successfully.")
